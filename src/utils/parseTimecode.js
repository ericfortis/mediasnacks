/** Converts time or timecode to seconds */
export function parseTimecode(time) {
	if (Number.isFinite(time))
		return time

	const parts = time.split(':').map(Number)
	if (parts.some(isNaN) || parts.length > 3)
		throw new Error(`Invalid time: ${time}`)

	if (parts.length === 3) // HH:MM:SS or HH:MM:SS.mmm
		return (3600 * parts[0]) + (60 * parts[1]) + parts[2]

	if (parts.length === 2) // MM:SS or MM:SS.mmm
		return (60 * parts[0]) + parts[1]

	return parts[0]
}

export function toTimecode(s) {
	if (String(s).includes(':'))
		return s

	const hr = Math.floor(s / 3600)
	const min = Math.floor(s % 3600 / 60)
	const res = []
	if (hr) res.push(hr)
	if (hr || min) res.push(min)
	res.push(Math.floor(s % 60))
	res.push('00') // TODO consider FPS for frames
	return res
		.map(n => String(n).padStart(2, '0'))
		.join(':')
}
