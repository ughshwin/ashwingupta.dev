/** The controls describe causal, illustrative states, not live systems. Project
 * measurements are inherited from the canonical catalogue's documented parts. */
const option=(value,label)=>({value,label});
const group=(key,label,values,initial=values[0][0])=>({key,label,initial,options:values.map(([value,label])=>option(value,label))});
const variant=(title,description,result,part)=>({title,description,result,part});
const study=(title,description,caption,controls,variants)=>({title,description,caption,controls,variants});
export const workbenches={
 'hsbc-voice':study('Concurrency workbench','Compare the original and refactored VM architectures.','Architecture illustration, not live telemetry',[
  group('arch','Architecture',[['before','Original'],['after','Refactored']],'after'),
  group('stage','Trace the call',[['0','SIP ingress'],['1','CPU workers'],['2','Speech / LLM'],['3','Trace logs']],'1')
 ],{}),
 controla:study('Inference routing console','Inspect how task constraints shape a routing decision.','Illustrative profiles and VRAM thresholds, not model benchmarks',[
  group('task','Request type',[['text','Text'],['reason','Reasoning'],['speech','Speech'],['vision','Vision']]),
  group('vram','Available VRAM',[['4','4 GB'],['8','8 GB'],['16','16 GB']],'8')
 ],{}),
 scholaros:study('Research provenance explorer','Trace a claim to its source or compare competing evidence.','Synthetic research example',[
  group('research','Inspect evidence',[['a','Trace claim A'],['b','Trace claim B'],['conflict','Compare claims']])
 ],{}),
 pinns:study('Physics constraint lab','Select a domain to see what the governing equation constrains.','Conceptual boundary conditions; not a numerical solution',[
  group('mode','Physics domain',[['flow','Fluid flow'],['structure','Beam deflection'],['heat','Heat transfer']])
 ],{
  flow:variant('Constrain the velocity field','Burgers’ equation constrains the field alongside observed samples. The loss combines observation error with the governing-equation residual.','Fluid dynamics',1),
  structure:variant('Respect structural boundary conditions','The cantilever’s fixed end constrains displacement and slope. A structural residual penalizes invalid predicted deflection.','Structural mechanics',0),
  heat:variant('Respect the thermal boundary','A prescribed temperature or flux constrains the predicted temperature field. The physics loss penalizes violations between observations.','Heat transfer',2)
 }),
 'process-dashboard':study('Process study workspace','Follow one process record from onboarding to its supporting evidence.','Illustrative workflow, no client captures',[
  group('mode','Inspect workflow',[['kickoff','Onboard'],['phases','Review phases'],['evidence','Trace evidence']])
 ],{
  kickoff:variant('Reuse the process workspace','One onboarding command creates a process instance instead of building a dashboard for every study.','Single-command onboarding',0),
  phases:variant('Keep eight artefact phases connected','The same process context accompanies the artefacts, validation and recording stages.','Eight live phases',1),
  evidence:variant('Open the supporting captured frame','Select a citation in a case summary to inspect the corresponding captured frame alongside the narrative.','Linked review panes',2)
 }),
 'process-execution':study('Replay execution comparator','Inspect the measured before-and-after changes by source of latency.','Recorded aggregate measurements from the internal validation workload',[
  group('mode','Compare execution measures',[['stalls','Hidden stalls'],['startup','Startup latency'],['throughput','Case time']])
 ],{
  stalls:variant('Remove delay that did not fail a case','A focus helper waited for a removed control. An existence guard and bounded evaluation removed the long gaps; a latency gate now detects their recurrence.','Hidden stalls eliminated',0),
  startup:variant('Remove work from the critical startup path','Local fonts and one identity hash reduced launch work; preventing output indexing removed the host-contention burst.','Reduced startup latency',1),
  throughput:variant('Separate execution efficiency from parallelism','Summed case time fell on the same 547 cases. Wall clock improved through both faster execution and five-to-seven worker admission.','Lower summed case time',2)
 }),
 physclip:study('Physics regime matcher','Choose the observed field and see the corresponding symbolic regime highlighted.','Conceptual embedding diagram, not measured similarity scores',[
  group('mode','Observed field',[['flow','Velocity field'],['heat','Temperature field']])
 ],{
  flow:variant('Align the field with its symbolic description','The observation encoder and equation encoder map paired descriptions into a shared space. Matching pairs are encouraged to converge.','Contrastive alignment',1),
  heat:variant('Choose a governing regime for the downstream solver','A temperature field is paired with a symbolic thermal description. A proposed downstream PINN can use the identified equation.','Regime handoff',2)
 }),
 'agent-control':study('Action approval checkpoint','Change the proposed action and inspect whether its existing approval still applies.','Illustrative policy trace; no command executes',[
  group('mode','Action proposal',[['approved','Approved action'],['changed','Changed payload'],['denied','Denied deletion']])
 ],{
  approved:variant('Bind approval to the exact proposal','The supervisor checks task authority and binds human approval to the action, target and payload before execution.','Approval matches',1),
  changed:variant('A modified proposal needs another decision','Changing a bound payload invalidates the previous approval. The new proposal must pass the policy and approval checks again.','Fresh approval required',1),
  denied:variant('Leave a durable record of the denial','A denied deletion is prevented at the managed action boundary. The journal can retain the decision separately from confirmed effects.','Execution blocked',2)
 }),
 'here-app':study('Multilingual specification trace','Switch languages without changing the specification that grounds the answer.','Invented vehicle specification; not a client record',[
  group('mode','Answer language',[['en','English'],['hi','Hindi'],['es','Spanish']])
 ],{
  en:variant('Ground the answer before generating prose','A language-aware query retrieves the same structured specification; the response is checked against the retrieved value.','Specification preserved',1),
  hi:variant('Maintain an invariant source value','The language changes, but the retrieved engine displacement stays identical. Language-specific generation must preserve its numerical meaning.','Specification preserved',0),
  es:variant('Validate the answer against the source','The answer is generated in the target language and checked against the same structured specification.','Specification preserved',2)
 }),
 'skill-recommendation-engine':study('Skill relationship graph','Change the seed skill or add a taxonomy node to inspect a weighted recommendation path.','Illustrative graph; weights and skills are examples',[
  group('mode','Graph operation',[['python','Python profile'],['sql','SQL profile'],['new','Add a skill']])
 ],{
  python:variant('Traverse related skills','A weighted directed graph lets related skill nodes contribute to a recommendation without requiring exact terms.','Python → related skills',1),
  sql:variant('Use the seed to change the recommendation','Selecting a different profile changes the relevant outgoing paths rather than requiring a different model.','SQL → related skills',2),
  new:variant('Extend the taxonomy locally','Adding a skill creates or updates graph relationships rather than requiring batch retraining of the taxonomy.','Graph updated',0)
 }),
 'azure-infra-docs':study('Cloud inventory to document','Compare the manual workflow with the live-state documentation path.','Illustrative resources and document, not a customer subscription',[
  group('mode','Documentation method',[['manual','Manual exports'],['live','Live inventory'],['document','Generated SDD']],'live')
 ],{
  manual:variant('Reconstruct an architecture by hand','Engineers previously combined subscription exports and manually created infrastructure diagrams.','Manual workflow',0),
  live:variant('Read deployed state from the subscription','The pipeline starts from a subscription identifier and enumerates resource groups and their deployed resources.','Live-state inventory',1),
  document:variant('Generate grounded architecture documentation','Observed resources populate the generated document and PlantUML representation instead of fabricated infrastructure.','Grounded SDD',2)
 }),
 pageindexollama:study('Provider-aware document traversal','Switch the runtime or examine how normalized completion signals preserve the document tree.','Illustrative document tree and completion events',[
  group('mode','Runtime',[['original','Original provider'],['ollama','Ollama'],['llama','llama.cpp'],['vllm','vLLM']],'ollama')
 ],{
  original:variant('A provider-specific traversal contract','The original implementation expected OpenAI’s completion format throughout the traversal.','Provider coupling',0),
  ollama:variant('Build a document tree offline','Normalize the runtime’s completion status into the provider-agnostic traversal contract.','Local indexing',2),
  llama:variant('Preserve traversal across runtimes','The provider adapter normalizes stop and completion signals before the tree traversal reads them.','Normalized completion',1),
  vllm:variant('Keep tree logic independent of the runtime','The same traversal consumes normalized completion signals, irrespective of provider-specific response details.','Normalized completion',1)
 }),
 'ashwingupta-dev':study('Rendering architecture comparator','Compare the historical DOM animation with the shared canvas rewrite.','Historical case-study architecture, not a live FPS measurement',[
  group('mode','Rendering architecture',[['dom','Animated DOM'],['canvas','Shared canvas']],'canvas')
 ],{
  dom:variant('Individual animated elements','Hundreds of DOM nodes previously carried their own animation and layer work; the case study reports the original frame time.','18–25 ms previous frame time',2),
  canvas:variant('One animation loop across the visual layers','The rewrite consolidates animation into one shared canvas and preserves semantic interface content above it.','Shared render loop',2)
 }),
 'ncisct-2022':study('Question generation desk','Follow a sample passage through noun extraction, distractor selection and question generation.','Invented sample text, not the paper’s evaluation passage',[
  group('mode','Generation stage',[['passage','Passage'],['choices','Distractors'],['question','Question']])
 ],{
  passage:variant('Find the concepts worth testing','The described workflow summarizes a passage and selects nouns as potential answer terms.','Extract answer term',0),
  choices:variant('Find plausible alternatives','WordNet and ConceptNet provide related terms to build distractors without treating them as correct answers.','Construct choices',1),
  question:variant('Assemble a reviewable question','The generator combines the selected answer and alternatives into a question for human review.','Review question',2)
 })
};
export function initialState(definition){return Object.fromEntries(definition.controls.map(g=>[g.key,g.initial]));}
export const candidates=[
 {name:'Compact text',mem:4,types:['text','reason'],priority:1},
 {name:'Large text',mem:12,types:['text','reason'],priority:2},
 {name:'Speech model',mem:6,types:['speech'],priority:1},
 {name:'Vision model',mem:8,types:['vision'],priority:1}
];
export function route(state){
 const fit=candidates.filter(c=>c.types.includes(state.task)&&c.mem<=Number(state.vram));
 const chosen=[...fit].sort((a,b)=>state.task==='reason'?b.priority-a.priority:a.mem-b.mem)[0]??null;
 return {fit,chosen,states:candidates.map(c=>c===chosen?'selected':!c.types.includes(state.task)?'capability':c.mem>Number(state.vram)?'memory':'eligible')};
}
export function readState(entry,state){
 const {id,parts}=entry;
 const definition=workbenches[id];
 let detail,metrics;
 if(id==='hsbc-voice'){
  const after=state.arch==='after',st=Number(state.stage);
  detail=[
   variant('Distribute incoming SIP sessions','The SIP proxy routes sessions into the media-processing VM.','SIP / RTP',0),
   after?variant('One independent process per core','Eight CPU-pinned instances run asyncio and uvloop; session coroutines stay in their owning process.','8 of 8 cores active',1):variant('One interpreter becomes the limit','A single Python process and GIL-bound threading limited the original VM to 20 calls despite low aggregate CPU use.','1 of 32 cores active',0),
   variant('Processing follows the media stream','Audio reaches STT and the LLM summarisation stage. The highlighted path indicates the selected stage, not a packet replay.',after?'Speech-to-screen latency <2 s':'Original pipeline',1),
   after?variant('Correlate evidence across services','The correlator links service logs to the same call to trace a failure.','Correlated logs',2):variant('Manual incident reconstruction','Engineers previously reconstructed failures from separate services.','1–2 hours original MTTR',2)
  ][st];
  metrics=[{value:after?'140–160':'20',label:'Concurrent calls per VM'},{value:after?'~15':'80+',label:'VMs in deployment architecture'},{value:after?'$8K':'$118K',label:after?'Projected monthly compute cost':'Original monthly compute cost'}];
  if(st===3&&after)metrics=parts[2].metrics;
 }else if(id==='controla'){
  const {fit,chosen}=route(state);
  detail=variant(chosen?'Capability and VRAM filtering':'Do not dispatch an incompatible request',chosen?'The fixture filters by modality and VRAM, preferring a compact fit for text and a larger eligible profile for reasoning. The production scorer uses additional contextual signals.':'No illustrative candidate meets both constraints. The request is queued instead of dispatching to an incompatible profile.',chosen?'Dispatch to '+chosen.name:'Queue: no eligible profile',1);
  metrics=[...parts[2].metrics,parts[1].metrics[0]];
 }else if(id==='scholaros'){
  const cf=state.research==='conflict',letter=state.research==='b'?'B':'A';
  detail=cf?variant('Expose conflicting evidence','The two invented claims describe equivalent conditions but point in opposite directions. The contradiction report retains both source references.','Polarity disagreement',2):variant('Follow the evidence binding','Claim '+letter+' remains linked to its source chunk and deterministic extraction step.','Claim '+letter+' → source '+letter,0);
  metrics=[...parts[0].metrics,...parts[2].metrics];
 }else{
  detail=definition.variants[state.mode];
  metrics=parts[detail.part].metrics;
  // Keep the selected engineering decision linked to its section while
  // exposing the measured project context, not just incidental part counts.
  const picks={
   pinns:[[0,0],[1,0],[2,0]],
   'process-dashboard':state.mode==='evidence'?[[0,0],[1,0],[2,0]]:[[0,0],[0,1],[1,0]],
   'agent-control':[[1,0],[2,0],[2,1]],
   'here-app':[[0,0],[1,0],[2,0]],
   'skill-recommendation-engine':[[2,0],[1,0],[0,0]],
   'azure-infra-docs':state.mode==='live'?[[1,0],[2,0],[2,1]]:[[0,0],[2,0],[2,1]],
   pageindexollama:[[0,0],[1,0],[2,0]],
   'ashwingupta-dev':[[0,0],[2,0],[2,1]],
   'ncisct-2022':[[0,0],[1,0],[2,0]]
  }[id];
  if(picks)metrics=picks.map(([p,m])=>parts[p].metrics[m]);
 }
 return {...detail,metrics,section:parts[detail.part]?.section};
}

