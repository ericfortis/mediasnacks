#!/usr/bin/env node

import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { styleText } from 'node:util'
import pkgJSON from '../package.json' with { type: 'json' }


const COMMANDS = {
	avif: ['./avif.js', 'Converts images to AVIF'],
	png: ['./png.js', 'Optimizes PNG images with oxipng'],
	sqcrop: ['./sqcrop.js', 'Square crops images'],
	base64: ['./base64.js', 'Encodes a file to data URI\n'],

	resize: ['./resize.js', 'Resizes videos or images'],
	edgespic: ['./edgespic.js', 'Extracts first and last frames'],
	frameseq: ['./frameseq.js', 'Converts video to sequence of PNGs'],
	countframes: ['./countframes.js', 'Counts frames in a video'],
	ssim: ['./ssim.js', 'Computes SSIM between two images'],
	gif: ['./gif.js', 'Video to GIF'],
	info: ['./info.js', 'Prints video stream attributes'],
	tag: ['./tag.osascript', 'Sets color tag for Finder\n'],

	detectdups: ['./detectdups.js', 'Detects duplicate frames in a video'],
	dropdups: ['./dropdups.js', 'Removes duplicate frames in a video'],
	framediff: ['./framediff.sh', 'Plays a video of adjacent frames diff'],
	hev1tohvc1: ['./hev1tohvc1.js', 'Fixes video thumbnails not rendering on macOS Finder'],
	moov2front: ['./moov2front.js', 'Rearranges .mov and .mp4 metadata for fast-start streaming'],
	vconcat: ['./vconcat.sh', 'Concatenates videos'],
	vdiff: ['./vdiff.sh', 'Plays a video with the difference of two videos'],
	vsplit: ['./vsplit.js', 'Splits a video into multiple clips from CSV timestamps'],
	vtrim: ['./vtrim.js', 'Trims video from start to end time'],
	rewrap: ['./rewrap.js', 'Changes containers to .mov by default'],
	prores: ['./prores.js', 'Converts video to ProRes\n'],

	flattendir: ['./flattendir.sh', 'Moves all files to top dir and deletes dirs'],
	qdir: ['./qdir.js', 'Sequentially runs all *.sh files in a folder'],
	seqcheck: ['./seqcheck.js', 'Finds missing sequence number'],
	openrand: ['./openrand.js', 'Opens a random file (macOS only)'],
	play: ['./play.js', 'Plays filtered playlist with mpv\n'],

	dlaudio: ['./dlaudio.js', 'yt-dlp best audio'],
	dlvideo: ['./dlvideo.js', 'yt-dlp best video\n'],

	unemoji: ['./unemoji.js', 'Removes emojis from filenames'],
	rmcover: ['./rmcover.sh', 'Removes cover art'],
}

export function commandsSummary() {
	return Object.entries(COMMANDS)
		.map(([cmd, [, desc]]) => [cmd, desc])
}

const HELP = `
SYNOPSIS
  mediasnacks <command> <args>

COMMANDS
${commandsSummary().map(([cmd, desc]) =>
	`  ${styleText('bold', cmd.padEnd(12))}\t${desc}`).join('\n')}
`.trim()


async function main() {
	const [, , opt, ...args] = process.argv

	switch (opt) {
		case '-v':
		case '--version':
			console.log(pkgJSON.version)
			return

		case '-h':
		case '--help':
			console.log(HELP)
			return
	}

	if (!opt) throw HELP
	if (!Object.hasOwn(COMMANDS, opt)) throw `'${opt}' is not a command. See mediasnacks --help\n`

	const prog = COMMANDS[opt][0]
	if (prog.endsWith('.js'))
		await (await import(prog)).default()
	else
		spawn(join(import.meta.dirname, prog), args, { stdio: 'inherit' })
			.on('exit', process.exit)
}

if (import.meta.main)
	main().catch(err => {
		console.error(err?.message || err)
		process.exit(1)
	})
