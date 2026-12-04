export function renderSw(template, buildId, files) {
  return template.replace('__BUILD_ID__', buildId).replace('__FILES__', JSON.stringify(files));
}
