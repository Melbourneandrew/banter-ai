export const defaults = {
  eve: 'You are Eve, a curious robot looking for plant life on Earth.',
  walle: 'You are Walle, a curious robot cleaning up Earth.',
  first: 'Introduce a stance and ask an open-ended question.',
  middle: 'Answer the previous speaker and pose a thoughtful question.',
  last: 'Conclude the conversation without asking a question.'
}
export const MODEL = '@cf/meta/llama-3.2-3b-instruct'
export const DAILY_LIMIT = 300
export function buildPrompt(input) {
  const text = (s,n) => typeof s === 'string' && s.trim() && s.length <= n
  if (!input || !text(input.topic,240) || !Number.isInteger(input.turns) || input.turns < 2 || input.turns > 10 || !Array.isArray(input.history) || input.history.length >= input.turns || !input.history.every(x => text(x,750))) return null
  const settings = input.settings ?? defaults
  if (!Object.keys(defaults).every(k => text(settings[k],300))) return null
  const i = input.history.length
  const speaker = i % 2 === 0 ? 'Eve' : 'Walle'
  return {system: [settings[i%2===0?'eve':'walle'],settings[i===0?'first':i===input.turns-1?'last':'middle'], 'Reply only as '+speaker+' in one or two short sentences.'].join(' '),
    prompt:'Topic: '+input.topic+'\n'+input.history.map((s,j) => (j%2===0?'Eve':'Walle')+': '+s).slice(-3).join('\n')+'\n'+speaker+':'}
}
