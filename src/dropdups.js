import { resolve, parse, format } from 'node:path'
import { ProresProfiles } from './prores.js'
import { parseOptions } from './utils/parseOptions.js'
import { ffmpegWithProgress } from './utils/ffmpeg.js'
import { infoSummaryShort } from './info.js'


const PROFILE = ProresProfiles.default

const HELP = `
SYNOPSIS
  mediasnacks dropdups [-n <dup-frame-num>] <video>

DESCRIPTION
  Removes sequentially duplicate frames and outputs ProRes 422 HQ.

OPTIONS
  -n, --dup-frame-num <n>  Known frame interval to drop.
                           Default: n=0, which auto-detects repeated frames (slower)
  -s, --end <time>                         
  -e, --end <time>                         
                           

EXAMPLES
  Use n=2 when every other frame is repeated:
    mediasnacks dropdups -n2 vid.mov

  Use n=6 if e.g. a 25 fps got upped to 30 fps without interpolation:
    mediasnacks dropdups -n6 vid.mov
`


export default async function main() {
	const { values, files, usage } = await parseOptions(HELP, {
		'dup-frame-num': { short: 'n' },
		'start': { short: 's' },
		'end': { short: 'e' },
	})

	if (!files.length)
		throw usage('No video specified.')

	let dupFrameNum = values['dup-frame-num']
	if (dupFrameNum && !Number.isInteger(+dupFrameNum))
		throw usage('Invalid -n. It must be a positive integer.')

	const { start, end } = values
	if (start && isNaN(parseFloat(start))) throw usage('Invalid --start')
	if (end && isNaN(parseFloat(end))) throw usage('Invalid --end')

	for (const file of files) {
		console.log(await infoSummaryShort(file))
		await dropdups(resolve(file), dupFrameNum, start, end)
	}
}

export async function dropdups(video, dupFrameNum, start, end) {
	await ffmpegWithProgress(video, [
		'-an',
		start ? ['-ss', start] : [],
		end ? ['-to', end] : [],
		'-i', video,
		'-vf', dupFrameNum
			? `decimate=cycle=${dupFrameNum}`
			: 'mpdecimate,setpts=N/FRAME_RATE/TB',
		'-fps_mode', 'cfr',
		'-c:v', 'prores_ks', '-profile:v', PROFILE,
		makeOutputPath(video)
	].flat())
}

function makeOutputPath(video) {
	const abs = resolve(video)
	const { dir, name, ext } = parse(abs)
	return ext.toLowerCase() === '.mov'
		? format({ dir, name: `${name}.dedup`, ext: '.mov' })
		: format({ dir, name, ext: '.mov' })
}
