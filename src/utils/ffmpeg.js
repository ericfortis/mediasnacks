import os from 'node:os'
import { spawn } from 'node:child_process'
import { printProgress, showCursor } from './printProgress.js'
import { videoAttrs } from './videoAttrs.js'
import { runSilently } from './subprocess.js'
import { timeToSeconds } from './Time.js'


async function assertUserHasFFmpeg() {
	try {
		await runSilently('ffmpeg', ['-version'])
		await runSilently('ffprobe', ['-version'])
	}
	catch {
		throw new Error('ffmpeg not found. Please install ffmpeg.')
	}
}


export async function ffmpeg(args) {
	await assertUserHasFFmpeg()
	return runSilently('ffmpeg', args)
}


export async function ffmpegWithProgress(input, args, onProgress = printProgress) {
	await assertUserHasFFmpeg()

	const vStart = args.includes('-ss')
		? timeToSeconds(args[args.indexOf('-ss') + 1])
		: 0
	const vEnd = args.includes('-to')
		? timeToSeconds(args[args.indexOf('-to') + 1])
		: (await videoAttrs(input)).duration

	const vTimespan = vEnd - vStart

	const p = spawn('ffmpeg', [
		'-v', 'error',
		'-nostats',
		'-progress', 'pipe:1',
		...args
	], { stdio: ['inherit', 'pipe', 'pipe'] })

	const taskStart = performance.now()
	p.stdout.on('data', chunk => {
		const m = chunk.toString().match(/out_time_us=(\d+)/)
		if (!m)
			return
		const msElapsed = performance.now() - taskStart
		const progress = Math.min(1, Number(m[1]) / (vTimespan * 1e6))
		const msETA = msElapsed * (1 - progress) / progress
		onProgress(progress, msElapsed, msETA)
	})

	process.on('SIGINT', () => {
		p?.kill('SIGINT')
		showCursor()
		console.log('\nAborted')
		process.exit(128 + os.constants.signals.SIGINT)
	})
	p.stderr.pipe(process.stderr)

	await new Promise((resolve, reject) => {
		p.on('error', reject)
		p.on('close', code => {
			if (code) reject(Error(`ffmpeg failed with code ${code}`))
			else resolve()
		})
	})
}
