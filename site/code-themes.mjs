// The code colours of the docs: the dotai UI's own palette, few and meaningful, instead of a stock editor theme.
// Flags and keys are the blue of the mark, strings the base layer's teal, numbers the variant's amber, keywords the
// profile's plum; the rest is ink. Hex values are the UI's oklch tokens converted (see styles/docs.css).
const scopes = (c) => [
  { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: c.comment } },
  { scope: ['string', 'string.quoted', 'punctuation.definition.string'], settings: { foreground: c.teal } },
  { scope: ['string.unquoted'], settings: { foreground: c.ink2 } },
  { scope: ['constant.numeric', 'constant.language', 'constant.character'], settings: { foreground: c.amber } },
  { scope: ['keyword', 'storage', 'keyword.control', 'support.type', 'entity.name.type'], settings: { foreground: c.plum } },
  { scope: ['constant.other.option', 'constant.other.option.dash', 'variable.parameter', 'entity.other.attribute-name'], settings: { foreground: c.blue } },
  { scope: ['entity.name.tag.yaml', 'support.type.property-name', 'support.type.property-name.json', 'meta.object-literal.key'], settings: { foreground: c.blue } },
  { scope: ['entity.name.function', 'support.function', 'entity.name.command', 'support.function.builtin'], settings: { foreground: c.ink } },
  { scope: ['variable', 'variable.other', 'punctuation.definition.variable'], settings: { foreground: c.ink2 } },
  { scope: ['keyword.operator', 'punctuation', 'meta.separator', 'keyword.operator.pipe'], settings: { foreground: c.ink3 } },
  { scope: ['markup.heading', 'entity.name.section'], settings: { foreground: c.ink, fontStyle: 'bold' } },
]

const dark = { ink: '#ebedf1', ink2: '#b1b4bc', ink3: '#979ba4', comment: '#7c8088', blue: '#96b4ff', teal: '#6ac9ce', amber: '#e7b369', plum: '#c59fe1' }
const light = { ink: '#151924', ink2: '#4b5059', ink3: '#626670', comment: '#71747d', blue: '#274ab9', teal: '#00666b', amber: '#875814', plum: '#72478f' }

export const dotaiDark = {
  name: 'dotai-dark',
  type: 'dark',
  colors: { 'editor.background': '#1e2229', 'editor.foreground': dark.ink },
  tokenColors: [{ settings: { foreground: dark.ink } }, ...scopes(dark)],
}

export const dotaiLight = {
  name: 'dotai-light',
  type: 'light',
  colors: { 'editor.background': '#eff1f6', 'editor.foreground': light.ink },
  tokenColors: [{ settings: { foreground: light.ink } }, ...scopes(light)],
}
