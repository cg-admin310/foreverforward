import type { BucketId } from "../buckets";
import { award, syncNow } from "../progress";

// Shared by both renderers. The daily key identifies the task, never the device.
export const SYNC_TASKS = {
  wires: ["science","Get the block online","Connecting a network"],
  repair: ["science","Fix the outage","Troubleshooting a network"],
  copycat: ["science","Spot the copycat","Recognizing unsafe messages"],
  cloud: ["science","Save it to the cloud","Restoring a backup"],
  robot: ["science","Build a robot","Design and sequencing"],
  parts: ["science","Find all ten parts","Computer hardware"],
  warm: ["science","Find the warm side","Heat and airflow"],
  fan: ["science","Make a paper fan","Moving air"],
  teach: ["talk","Be the teacher","Explaining an idea"],
  ask: ["talk","Ask each other","Listening and taking turns"],
  five: ["talk","High five!","Working together"],
} as const satisfies Record<string,readonly [BucketId,string,string]>;

export function finishSyncTask(id: keyof typeof SYNC_TASKS, mode: "Flat"|"3D"|"Together"|"Hunt", check?:{right:number;of:number}) {
  const [subject,title,skill] = SYNC_TASKS[id];
  award(subject,10,{title,skill,mode,page:"fullsync-"+id,...check});
  void syncNow();
  window.dispatchEvent(new Event("lula-sync-finish"));
}
