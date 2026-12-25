import { resolve, parse } from 'node:path'
import { parseOptions } from './utils/parseOptions.js'
import { ffmpeg } from './utils/ffmpeg.js'
import { infoSummaryShort } from './info.js'
import { replaceExt } from './utils/fs-utils.js'


const HELP = `
SYNOPSIS
  mediasnacks rewrap [-e, --ext <new-extension>] <videos>

DESCRIPTION
  Without re-encoding, changes container to .mov by default

EXAMPLES
  mediasnacks rewrap *.mp4
  mediasnacks rewrap --ext .mp4 video.mov
`

export default async function main() {
	const { values, files, usage } = await parseOptions(HELP, {
		'ext': { short: 'e', default: '.mov' }
	})

	if (!files.length)
		throw usage('No video specified')

	for (const file of files) {
		console.log(await infoSummaryShort(file))
		await rewrap(resolve(file), values.ext)
	}
}

export async function rewrap(video, extension) {
	if (parse(video).ext === extension)
		throw `New file extension must be different`

	await ffmpeg([
		'-i', video,
		'-c', 'copy',
		replaceExt(video, extension)
	])
}
