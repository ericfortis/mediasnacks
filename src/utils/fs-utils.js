import { randomUUID } from 'node:crypto'
import { lstatSync, readdirSync } from 'node:fs'
import { mkdir, unlink, rename } from 'node:fs/promises'
import { dirname, extname, join, parse, basename } from 'node:path'


export const lstat = f => lstatSync(f, { throwIfNoEntry: false })
export const isFile = path => lstat(path)?.isFile()


export function replaceExt(file, ext) {
	const { dir, name } = parse(file)
	return join(dir, name + ext)
}

export function replaceDir(dir, file) {
	return dir
		? join(dir, basename(file))
		: file
}

export const uniqueFilenameFor = file =>
	join(dirname(file), randomUUID() + extname(file))


export async function overwrite(src, target) {
	await unlink(target)
	await rename(src, target)
}

export async function mkDir(path) {
	try {
		await mkdir(path, { recursive: true })
	}
	catch (err) {
		if (err.code !== 'EEXIST')
			throw err
	}
}

export function findFiles({ dir, regex, recursive, ignoredDirs = [] }) {
	return readdirSync(dir, { withFileTypes: true, recursive })
		.filter(entry =>
			entry.isFile()
			&& !entry.name.startsWith('.')
			&& !ignoredDirs.some(d => entry.parentPath.includes(d))
			&& regex.test(entry.name))
		.map(entry => join(entry.parentPath, entry.name))
}
