/** Cool only the warm wood tones of the pier; keep its silhouette and contrast. */
export function weatherCoastPier(markup) {
  return markup.replace(
    /<symbol id="coast-kit-sprite-platform-0"[^>]*>[\s\S]*?<\/symbol>/g,
    (symbol) =>
      symbol.replace(/fill="#([a-f0-9]{6})"/g, (fill, hex) => {
        const [r, g, b] = hex.match(/../g).map((part) => parseInt(part, 16));
        if (r <= b + 12) return fill;
        const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const color = [r, g, b]
          .map((channel, i) =>
            Math.max(0, Math.min(255, Math.round(0.7 * channel + 0.3 * light + [-5, 1, 9][i])))
              .toString(16)
              .padStart(2, '0'),
          )
          .join('');
        return `fill="#${color}"`;
      }),
  );
}
