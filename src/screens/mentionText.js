// Preserve links outside an edit and discard any link whose label was changed.
export function adjustTags(tags,oldText,next) {
  let start=0, end=oldText.length;
  const delta=next.length-oldText.length;
  while (start<Math.min(oldText.length,next.length) && oldText[start]===next[start]) start++;
  while (end>start && end+delta>start && oldText[end-1]===next[end+delta-1]) end--;
  return tags.flatMap(tag=>{
    if (tag.end<=start) return [tag];
    if (tag.start>=end) return [{...tag,start:tag.start+delta,end:tag.end+delta}];
    return [];
  });
}
