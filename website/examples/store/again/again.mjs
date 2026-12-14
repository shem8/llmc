// Asks the same model, with Ollama's usual settings, to write the whole system from the English.
import fs from "node:fs"; import path from "node:path";
const out=import.meta.dirname, st=path.dirname(out); // answers vary from run to run
const order=["models/customer","models/order","models/refund","functions/loyalty","functions/shipping","functions/discount","functions/order-total","functions/refund-policy","functions/refund-email","functions/receipt"];
for(const [name,from] of [["base-1","base"],["base-2","base"],["base-3","base"],["policy","policy"],["loyal","loyal"],["customer","customer"]]){
  const specs=order.map(id=>fs.readFileSync(path.join(st,from,"spec",id+".md"),"utf8"));
  const files=specs.map(s=>s.match(/^output: (.*)$/m)[1]);
  const prompt=`Write a small TypeScript system from these definitions. Each definition describes one file: its header lists the output path, the imports and the exact exports. Follow each one exactly.\n\n${specs.join("\n\n")}\n\nReturn all ${files.length} files. Before each file write a line "=== path", then the file in a code block. No explanations.`;
  const t=Date.now();
  const r=await fetch("http://127.0.0.1:11434/api/chat",{method:"POST",body:JSON.stringify({model:"qwen2.5-coder:14b",stream:false,options:{num_ctx:8192},messages:[{role:"user",content:prompt}]})}).then(r=>r.json());
  const text=r.message.content; fs.writeFileSync(path.join(out,name+".txt"),text);
  console.log(name,((Date.now()-t)/1000).toFixed(0)+"s");
}
