export type Att = { name: string; size: number; text?: string; image?: string }
export async function parse(f: File): Promise<Att> {
  const ext = f.name.split('.').pop()!.toLowerCase(), base = { name: f.name, size: f.size }
  if (f.size > 4e6) throw new Error(`${f.name}: limit is 4 MB.`)
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    if (f.size > 1e6) throw new Error(`${f.name}: image limit is 1 MB.`)
    return { ...base, image: await new Promise<string>(ok => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(f) }) }
  }
  let text = ''
  if (['txt', 'md', 'csv', 'json'].includes(ext)) text = await f.text()
  else if (ext === 'pdf') {
    const { extractText } = await import('unpdf')
    text = (await extractText(new Uint8Array(await f.arrayBuffer()), { mergePages: true })).text
  } else if (ext === 'docx') {
    const m = await import('mammoth')
    text = (await m.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value
  } else if (ext === 'xlsx') {
    const X = await import('xlsx'), wb = X.read(await f.arrayBuffer())
    text = wb.SheetNames.map(n => X.utils.sheet_to_csv(wb.Sheets[n])).join('\n')
  } else throw new Error(`${f.name}: unsupported type. Save .doc files as .docx.`)
  return { ...base, text: text.slice(0, 20000) }
}
