export default function RelaySettings() {
  return <details style={{marginTop:18}}>
    <summary style={{cursor:"pointer"}}>Voice relay test</summary>
    <p style={{fontSize:14,marginBlock:12}}>Normally calls use a direct connection when available. Enable this to test TURN on your next call. If no temporary relay is available, the call will stop.</p>
    <label><input type="checkbox" defaultChecked={sessionStorage.getItem("swipr.forceTurn")==="true"}
      onChange={event=>event.target.checked ? sessionStorage.setItem("swipr.forceTurn","true") : sessionStorage.removeItem("swipr.forceTurn")}/> Require TURN in this tab</label>
  </details>;
}
