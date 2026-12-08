import {performance} from 'node:perf_hooks';
import {writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {Stack,Queue,DoublyLinkedList,Graph,traverseTree,sumTree} from '../src/lib/structures.ts';

const output=resolve(process.argv[2]||'../../work/benchmark-results');await mkdir(output,{recursive:true});
const results=[];
function measure(name,n,run){run();const samples=[];for(let repeat=0;repeat<7;repeat++){const start=performance.now();run();samples.push(performance.now()-start);}const sorted=[...samples].sort((a,b)=>a-b);results.push({name,n,median_ms:+sorted[3].toFixed(6),samples_ms:samples.map(s=>+s.toFixed(6))});}
for(const n of [100,1000,5000]){
 measure('Stack: n push + n pop',n,()=>{const s=new Stack();for(let i=0;i<n;i++)s.push(i);for(let i=0;i<n;i++)s.pop();});
 measure('Queue: n enqueue + n dequeue',n,()=>{const q=new Queue();for(let i=0;i<n;i++)q.enqueue(i);for(let i=0;i<n;i++)q.dequeue();});
 measure('Linked List: n unique appends + traversal',n,()=>{const l=new DoublyLinkedList();for(let i=0;i<n;i++)l.append(String(i),i);l.toArray();});
 const root={id:'root',value:0,children:Array.from({length:n},(_,i)=>({id:String(i),value:1,children:[]}))};
 measure('Tree: recursive traversal + aggregation',n,()=>{traverseTree(root,()=>{});sumTree(root,v=>v);});
 const graph=new Graph();for(let i=0;i<n;i++)graph.addVertex(String(i),i);for(let i=1;i<n;i++)graph.addEdge(String(i-1),String(i));
 measure('Graph: BFS shortest path on a chain',n,()=>graph.shortestPath('0',String(n-1)));
}
const report={generated_at:new Date().toISOString(),node:process.version,platform:process.platform,architecture:process.arch,method:'1 warm-up and 7 measured runs; median wall-clock milliseconds; deterministic synthetic inputs; no network or database',results};
await writeFile(resolve(output,'benchmark.json'),JSON.stringify(report,null,2));
await writeFile(resolve(output,'benchmark.csv'),'operation,n,median_ms\n'+results.map(r=>`"${r.name}",${r.n},${r.median_ms}`).join('\n')+'\n');
console.log(JSON.stringify(report,null,2));
