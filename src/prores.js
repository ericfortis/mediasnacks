import { resolve, parse, join } from 'node:path'
import { existsSync } from 'node:fs'
import { parseOptions } from './utils/parseOptions.js'
import { ffmpegWithProgress } from './utils/ffmpeg.js'
import { runSilently } from './utils/subprocess.js'
import { parseTimecode, toTimecode } from './utils/parseTimecode.js'
import { replaceDir } from './utils/fs-utils.js'
import { infoSummaryShort } from './info.js'

const COMPRESSOR_BIN = '/Applications/Compressor.app/Contents/MacOS/Compressor'
const COMPRESSOR_PRESETS_DIR = '/Applications/Compressor.app/Contents/PlugIns/Compressor/CompressorKit.bundle/Contents/Frameworks/Compressor.framework/Versions/A/Frameworks/StompUI.framework/Versions/A/Resources/BuiltInSettings/ProRes/'
const COMPRESSOR_OUT_DIR = join(process.env.HOME, 'Movies') // Movies dir is allowed by default

// https://github.com/oyvindln/vhs-decode/wiki/ProRes-The-Definitive-FFmpeg-Guide#profiles-can-be-the-following
export const ProresProfiles = new class {
	default = 3

	profiles = {
		// 10-bit color depth
		0: '422 Proxy',
		1: '422 LT',
		2: '422 Standard',
		3: '422 High Quality',

		// 12-bit
		4: '4444',
		5: '4444XQ'
	}

	compressorPresets = {
		0: COMPRESSOR_PRESETS_DIR + 'proRes422ProxyName.compressorsetting',
		1: COMPRESSOR_PRESETS_DIR + 'proRes422LTName.compressorsetting',
		2: COMPRESSOR_PRESETS_DIR + 'proRes422Name.compressorsetting',
		3: COMPRESSOR_PRESETS_DIR + 'proRes422HQName.compressorsetting',
		4: COMPRESSOR_PRESETS_DIR + 'proRes4444Name.compressorsetting',
		5: COMPRESSOR_PRESETS_DIR + 'proRes4444XQName.compressorsetting',
	}

	list = () => Object.keys(this.profiles)
	isValid = n => Object.hasOwn(this.profiles, n)
	table = () => Object.entries(this.profiles)
}


const HELP = `
SYNOPSIS
  mediasnacks prores [options] <video>

DESCRIPTION
  Converts a video to Apple ProRes with Apple Compressor or FFmpeg as fallback.

OPTIONS
  -p, --profile <n>    Default: ${ProresProfiles.default} (${ProresProfiles.profiles[ProresProfiles.default]})
  -s, --start <time>   Unset by default (from beginning)
  -e, --end   <time>   Unset by default (until end of video)
  
PROFILES
${ProresProfiles.table().map(([num, name]) =>
	`  ${num}: ${name}`).join('\n')}

TIME FORMAT
  5.1      -- seconds
  20:10:12  -- timecode for 20m 10s and 12 frames

EXAMPLES
  mediasnacks prores --end=60 video.mov   // outputs video.prores.mov
  mediasnacks prores -p2 *.mov
`


export default async function main() {
	const { values, files, usage } = await parseOptions(HELP, {
		profile: { short: 'p', default: String(ProresProfiles.default) },
		start: { short: 's' },
		end: { short: 'e' },
	})

	if (!ProresProfiles.isValid(Number(values.profile)))
		throw usage('Invalid profile. Must be one of: ' + ProresProfiles.list().join(','))

	if (files.length !== 1)
		throw usage('Expected 1 argument: video file.')

	const video = resolve(files[0])
	console.log(await infoSummaryShort(video))
	await prores({
		video,
		...values,
		output: outputFilename(video)
	})
}

function outputFilename(video) {
	const { name, dir } = parse(video)
	const candidate = join(dir, `${name}.mov`)
	return existsSync(candidate)
		? join(dir, `${name}.prores.mov`)
		: candidate
}

export async function prores({ video, profile, start, end, output }) {
	const preset = ProresProfiles.compressorPresets[profile]
	if (existsSync(COMPRESSOR_BIN) && existsSync(preset)) {
		output = replaceDir(COMPRESSOR_OUT_DIR, output)
		await compressor({ video, preset, start, end, output })
		console.log('file://' + output)
	}
	else
		await ffmpegWithProgress(video, [
			start ? ['-ss', start] : [],
			end ? ['-to', end] : [],
			'-i', video,
			'-c:v', 'prores_ks', '-profile:v', profile,
			output
		].flat())
}

async function compressor({ video, preset, start, end, output }) {
	const { stdout, stderr } = await runSilently(COMPRESSOR_BIN, [
		'-batchname', 'mediasnacks',
		'-jobpath', video,
		'-settingpath', preset,
		'-locationpath', output,
		start ? ['-in', toTimecode(start)] : [],
		end ? ['-out', toTimecode(end)] : [],
	].flat())

	const text = `${stdout}\n${stderr}`
	const id = text.match(/batchid["'\s:=]+([\w-]+)/i)?.[1] || text.match(/jobid["'\s:=]+([\w-]+)/i)?.[1]
	if (!id)
		throw new Error(`Compressor did not return a job id:\n${text}`)
}
