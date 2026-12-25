export function parseRelay(text) {
  const data = JSON.parse(text);
  const servers = data.iceServers ?? data;
  const entries = (Array.isArray(servers) ? servers : [servers]).flatMap(server => {
    const urls = [server.urls].flat().filter(url => typeof url==="string" && /^turns?:[^\s/]+$/i.test(url));
    if (!urls.length) return [];
    if (!server.username || !server.credential) throw new Error("Missing TURN credentials");
    return [{urls, username:server.username, credential:server.credential}];
  });
  if (!entries.length) throw new Error("Missing TURN server");
  return entries;
}

export function relayConfig() {
  return {iceServers:[{urls:"stun:stun.l.google.com:19302"}]};
}

export async function connectionRoute(pc) {
  const stats = await pc.getStats();
  const transport = [...stats.values()].find(item=>item.type==="transport" && item.selectedCandidatePairId);
  const pair = stats.get(transport?.selectedCandidatePairId);
  if (!pair) return "";
  return [pair.localCandidateId,pair.remoteCandidateId].some(id=>stats.get(id)?.candidateType==="relay") ? "TURN relay" : "Direct";
}
