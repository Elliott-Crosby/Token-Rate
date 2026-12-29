// USD for one request, or for several calls added together. `cached` and `written` are parts of
// `input`. `prompt` is the largest single prompt and picks the price band; it defaults to `input`.
export function usageCost(model, { input, output, cached = 0, written = 0, prompt = input }) {
  const rate = model.bands?.findLast(b => prompt > b.threshold) ?? model
  return ((input - cached - written) * rate.input + cached * (rate.read ?? rate.input)
    + written * (rate.write ?? rate.input) + output * rate.output) / 1e6
}
