import { useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";
import { BarChart3, Send, Copy, Check, Database, Sparkles, Table2, Download } from "lucide-react";
import "./App.css";

type InsightType="table"|"bar"|"line"|"kpi";
type QueryRow=Record<string,string|number|null>;
type Analysis={
  question:string;dataset:string;insightType:InsightType;title:string;answer:string;
  columns:string[];rows:QueryRow[];chartLabel?:string;chartValue?:string;
};
type Message={id:number;role:"user"|"assistant";text:string;data?:Analysis;error?:boolean};

const prompts=[
  "Show monthly onboarding applications",
  "Which branches have the highest rejection rate?",
  "Compare retail and SME onboarding volumes",
  "Show the top five customers by transaction value"
];

export default function App(){
  const [messages,setMessages]=useState<Message[]>([
    {id:0,role:"assistant",text:"Hello Sana! I’m your banking data analyst. Ask me a question about onboarding, branches, customers, or transactions."}
  ]);
  const [question,setQuestion]=useState("");
  const [loading,setLoading]=useState(false);
  const [copied,setCopied]=useState<string|null>(null);

  async function ask(value:string){
    const text=value.trim();
    if(!text||loading)return;
    setMessages(current=>[...current,{id:Date.now(),role:"user",text}]);
    setQuestion("");
    setLoading(true);
    try{
      const response=await fetch("/api/analyze",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({question:text})
      });
      const body=await response.json();
      if(!response.ok||!body.success){
        throw new Error(body.error?.message||"The request could not be completed.");
      }
      setMessages(current=>[...current,{
        id:Date.now()+1,role:"assistant",text:body.data.answer,data:body.data
      }]);
    }catch(error){
      setMessages(current=>[...current,{
        id:Date.now()+1,role:"assistant",
        text:error instanceof Error?error.message:"A technical error occurred.",
        error:true
      }]);
    }finally{setLoading(false);}
  }

  function submit(event:FormEvent){event.preventDefault();void ask(question);}

  async function copyText(key:string,text:string){
    await navigator.clipboard.writeText(text);
    setCopied(key);
    window.setTimeout(()=>setCopied(null),1600);
  }

  return(
    <div className="app-shell">
      <aside>
        <div className="brand"><div className="brand-mark"><BarChart3 size={20}/></div><span>Analytica</span></div>
        <div className="sidebar-label">New conversation</div>
        <button className="new-chat" onClick={()=>setMessages([{id:0,role:"assistant",text:"Hello! Ask me a business question about the banking data."}])}>+ New chat</button>
        <div className="sidebar-label">DATA SOURCES</div>
        <div className="source"><Database size={15}/><div><strong>Banking database</strong><span>4 tables connected</span></div></div>
        <div className="profile"><div className="avatar">SK</div><div><strong>Sana Khan</strong><span>Data Analyst</span></div></div>
      </aside>
      <main>
        <header><div><span className="status-dot"/> Banking Analytics <b>Live</b></div></header>
        <section className="chat">
          {messages.map((message)=>{
            if(message.role==="user")return(
              <div className="message user" key={message.id}>{message.text}</div>
            );
            return(
              <div className={`message assistant ${message.error?"error":""}`} key={message.id}>
                <div className="assistant-avatar"><Sparkles size={16}/></div>
                <div className="answer-wrap">
                  {message.text&&<p className="answer">{message.text}</p>}
                  {message.data&&                  <ResultCard message={message} copied={copied} onCopy={copyText}/>}
                </div>
              </div>
            );
          })}
          {loading&&<div className="message assistant"><div className="assistant-avatar"><Sparkles size={16}/></div><div className="typing"><i/><i/><i/></div></div>}
        </section>
        <footer>
          {messages.length===1&&<div className="suggestions">{prompts.map(prompt=><button key={prompt} onClick={()=>void ask(prompt)}>{prompt}</button>)}</div>}
          <form onSubmit={submit}>
            <input value={question} onChange={event=>setQuestion(event.target.value)} maxLength={500}
              placeholder="Ask a question about your banking data..." aria-label="Question"/>
            <button type="submit" disabled={!question.trim()||loading} aria-label="Send question"><Send size={18}/></button>
          </form>
        </footer>
      </main>
    </div>
  );
}

function ResultCard({message,copied,onCopy}:{
  message:Message;copied:string|null;
  onCopy:(key:string,text:string)=>Promise<void>
}){
  const data=message.data!;
  const chartRef=useRef<HTMLDivElement>(null);
  const currency=message.id.toString();
  const answerCopy=async()=>{
    await onCopy(`answer-${currency}`,`${data.title}\n${data.answer}`);
  };
  const tableText=[data.columns.join("\t"),...data.rows.map(row=>data.columns.map(col=>row[col]??"").join("\t"))].join("\n");
  function copyChart(){
    const svg=chartRef.current?.querySelector("svg");
    if(svg)void onCopy(`chart-${currency}`,new XMLSerializer().serializeToString(svg));
  }
  function exportCsv(){
    const csv=[data.columns.join(","),...data.rows.map(row=>data.columns.map(col=>JSON.stringify(row[col]??"")).join(","))].join("\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    const link=document.createElement("a");link.href=url;link.download="analysis.csv";link.click();URL.revokeObjectURL(url);
  }

  return(
    <div className="result-card">
      <div className="result-head">
        <div><span className="dataset"><Database size={12}/>{data.dataset}</span><h3>{data.title}</h3></div>
        <div className="copy-actions">
          <button onClick={answerCopy} title="Copy answer">{copied===`answer-${currency}`?<Check size={15}/>:<Copy size={15}/>}<span>Answer</span></button>
          {(data.insightType==="bar"||data.insightType==="line")&&<button onClick={copyChart} title="Copy chart SVG"><Copy size={15}/><span>Chart</span></button>}
          <button onClick={()=>void onCopy(`data-${currency}`,tableText)} title="Copy data"><Table2 size={15}/><span>Data</span></button>
          <button onClick={exportCsv} title="Download CSV"><Download size={15}/></button>
        </div>
      </div>
      {data.insightType==="kpi"&&<div className="kpi-grid">
        <div className="kpi"><span>Total value</span><strong>{Number(data.rows[0]?.total_value).toLocaleString("en-US")}</strong></div>
        <div className="kpi"><span>Transactions</span><strong>{data.rows[0]?.transaction_count}</strong></div>
      </div>}
      {(data.insightType==="bar"||data.insightType==="line")&&<div className="chart" ref={chartRef}>
        <ResponsiveContainer width="100%" height="100%">
          {data.insightType==="bar"?(
            <BarChart data={data.rows} margin={{top:10,right:10,left:-15,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey={data.chartLabel} tickLine={false}/>
              <YAxis tickLine={false}/><Tooltip/><Bar dataKey={data.chartValue} fill="#6757d9" radius={[5,5,0,0]}/>
            </BarChart>
          ):(
            <LineChart data={data.rows} margin={{top:10,right:10,left:-15,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey={data.chartLabel} tickLine={false}/>
              <YAxis tickLine={false}/><Tooltip/><Line type="monotone" dataKey={data.chartValue} stroke="#6757d9" strokeWidth={3} dot={{r:4}}/>
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>}
      {data.insightType==="table"&&<div className="table-wrap"><table><thead><tr>{data.columns.map(col=><th key={col}>{col.replace(/_/g," ")}</th>)}</tr></thead>
        <tbody>{data.rows.map((row,rowIndex)=><tr key={rowIndex}>{data.columns.map(col=><td key={col}>{row[col]?.toString().includes(".")?Number(row[col]).toLocaleString("en-US"):row[col]}</td>)}</tr>)}</tbody></table></div>}
    </div>
  );
}
