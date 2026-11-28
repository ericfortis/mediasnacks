import { resolve, parse, join } from 'node:path'
import { existsSync } from 'node:fs'
import { parseOptions } from './utils/parseOptions.js'
import { ffmpegWithProgress } from './utils/ffmpeg.js'
import { infoSummaryShort } from './info.js'


// https://github.com/oyvindln/vhs-decode/wiki/ProRes-The-Definitive-FFmpeg-Guide#profiles-can-be-the-following
export const ProresProfiles = new class {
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
	default = 3

	list = () => Object.keys(this.profiles)
	isValid = n => Object.hasOwn(this.profiles, n)
	table = () => Object.entries(this.profiles)
}


const HELP = `
SYNOPSIS
  mediasnacks prores [options] <video>

DESCRIPTION
  Converts a video to Apple ProRes

OPTIONS
  -p, --profile <n>    Default: ${ProresProfiles.default} (${ProresProfiles.profiles[ProresProfiles.default]})
  -s, --start <time>   Unset by default (from beginning)
  -e, --end   <time>   Unset by default (until end of video)
  
PROFILES
${ProresProfiles.table().map(([num, name]) =>
	`  ${num}: ${name}`).join('\n')}

TIME FORMAT
  5.1      -- pure seconds
  20:10.0  -- 20m 10s

EXAMPLES
  mediasnacks prores --end=60 video.mov   // outputs video.prores.mov
  mediasnacks prores -p2 *.mov
`


export default async function main() {
	const { values, files, usage } = await parseOptions(HELP, {
		profile: { short: 'p', type: 'string', default: String(ProresProfiles.default) },
		start: { short: 's', type: 'string' },
		end: { short: 'e', type: 'string' },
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
	await ffmpegWithProgress(video, [
		start ? ['-ss', start] : [],
		end ? ['-to', end] : [],
		'-i', video,
		'-c:v', 'prores_ks', '-profile:v', profile,
		output
	].flat())
}
