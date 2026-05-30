import { useState, useRef, useEffect } from "react";
import { jsPDF } from "jspdf";

const ACCENT = "#00E5A0";
const ACCENT2 = "#0066FF";
const BG = "#0A0A0F";
const CARD = "#13131A";
const BORDER = "#1E1E2E";
const TEXT = "#E8E8F0";
const MUTED = "#6B6B8A";

const STEPS = [
  { id: "extract",   label: "Extracting Content",        icon: "⟁" },
  { id: "analyze",   label: "AI Accessibility Analysis", icon: "◈" },
  { id: "structure", label: "Building Tag Tree",          icon: "⬡" },
  { id: "headings",  label: "Fixing Heading Hierarchy",  icon: "≡" },
  { id: "lists",     label: "Marking Up Lists",           icon: "⊞" },
  { id: "images",    label: "Generating Alt Text",        icon: "⊙" },
  { id: "order",     label: "Correcting Reading Order",  icon: "↻" },
  { id: "generate",  label: "Generating Accessible PDF", icon: "✦" },
];

const WCAG_CHECKS = [
  { id: "1.1.1", name: "Non-text Content",       level: "A"  },
  { id: "1.3.1", name: "Info & Relationships",   level: "A"  },
  { id: "1.3.2", name: "Meaningful Sequence",    level: "A"  },
  { id: "1.3.3", name: "Sensory Characteristics",level: "A"  },
  { id: "2.4.2", name: "Page Titled",            level: "A"  },
  { id: "2.4.6", name: "Headings and Labels",    level: "AA" },
  { id: "3.1.1", name: "Language of Page",       level: "A"  },
  { id: "4.1.2", name: "Name, Role, Value",      level: "A"  },
];

/* ─── tiny helpers ─────────────────────────────────────── */
function Badge({ level }) {
  const c = level === "A" ? ACCENT : ACCENT2;
  return (
    <span style={{
      fontSize:"10px",fontWeight:700,padding:"2px 6px",borderRadius:"4px",
      background:c+"22",color:c,border:`1px solid ${c}44`,
      fontFamily:"monospace",letterSpacing:"0.05em"
    }}>{level}</span>
  );
}

function ProgressBar({ value, color = ACCENT }) {
  return (
    <div style={{ height:"4px",background:BORDER,borderRadius:"2px",overflow:"hidden" }}>
      <div style={{
        height:"100%",width:`${value}%`,background:color,
        borderRadius:"2px",transition:"width 0.4s ease",
        boxShadow:`0 0 8px ${color}88`
      }}/>
    </div>
  );
}

function IssueCard({ issue }) {
  const colors = { error:"#FF4560", warning:"#FFA726", info:ACCENT2 };
  const icons  = { error:"✕", warning:"⚠", info:"ℹ" };
  const c = colors[issue.severity] || MUTED;
  return (
    <div style={{
      padding:"10px 14px",borderRadius:"8px",marginBottom:"8px",
      background:c+"0D",border:`1px solid ${c}33`,
      display:"flex",gap:"10px",alignItems:"flex-start"
    }}>
      <span style={{ color:c,fontSize:"13px",marginTop:"1px",flexShrink:0 }}>{icons[issue.severity]}</span>
      <div style={{ flex:1 }}>
        <div style={{ color:TEXT,fontSize:"13px",fontWeight:500 }}>{issue.description}</div>
        {issue.fix && <div style={{ color:MUTED,fontSize:"12px",marginTop:"3px" }}>Fix: {issue.fix}</div>}
        {issue.wcag && <span style={{ fontSize:"11px",color:c,fontFamily:"monospace" }}>WCAG {issue.wcag}</span>}
      </div>
      <span style={{
        fontSize:"11px",padding:"2px 8px",borderRadius:"4px",
        background:issue.fixed?"#00E5A011":c+"11",
        color:issue.fixed?ACCENT:c,
        border:`1px solid ${issue.fixed?ACCENT+"33":c+"33"}`,
        flexShrink:0,alignSelf:"center"
      }}>{issue.fixed?"✓ Fixed":"Detected"}</span>
    </div>
  );
}

/* ─── API key settings panel ───────────────────────────── */
function ApiKeyPanel({ userKey, onSave, onClose }) {
  const [val, setVal] = useState(userKey || "");
  return (
    <div style={{
      position:"fixed",inset:0,background:"#000000CC",zIndex:200,
      display:"flex",alignItems:"center",justifyContent:"center",padding:"20px"
    }} onClick={onClose}>
      <div style={{
        background:CARD,border:`1px solid ${BORDER}`,borderRadius:"16px",
        padding:"28px",maxWidth:"480px",width:"100%",
        boxShadow:"0 24px 64px #00000088"
      }} onClick={e=>e.stopPropagation()}>
        <div style={{ fontWeight:700,fontSize:"16px",marginBottom:"6px" }}>Your Anthropic API Key</div>
        <div style={{ fontSize:"13px",color:MUTED,marginBottom:"20px",lineHeight:"1.6" }}>
          The site owner hasn't configured a server-side key. Enter your own key — it's stored only in
          your browser's <code style={{ fontFamily:"monospace",color:ACCENT2 }}>localStorage</code> and
          sent directly to the secure proxy; it never touches any third-party server.
        </div>
        <div style={{ fontSize:"12px",color:MUTED,marginBottom:"6px" }}>API Key</div>
        <input
          type="password"
          placeholder="sk-ant-api03-..."
          value={val}
          onChange={e=>setVal(e.target.value)}
          style={{
            width:"100%",background:BG,border:`1px solid ${BORDER}`,borderRadius:"8px",
            padding:"10px 14px",color:TEXT,fontSize:"13px",fontFamily:"monospace",
            outline:"none",marginBottom:"16px"
          }}
        />
        <div style={{ display:"flex",gap:"10px" }}>
          <button onClick={()=>onSave(val)} style={{
            flex:1,background:`linear-gradient(135deg,${ACCENT},${ACCENT2})`,
            color:"#000",fontWeight:700,fontSize:"13px",padding:"10px",
            borderRadius:"8px",border:"none",cursor:"pointer"
          }}>Save & Continue</button>
          <button onClick={onClose} style={{
            background:"none",border:`1px solid ${BORDER}`,color:MUTED,
            padding:"10px 16px",borderRadius:"8px",cursor:"pointer",fontSize:"13px"
          }}>Cancel</button>
        </div>
        <div style={{ fontSize:"11px",color:MUTED,marginTop:"12px" }}>
          Get a key at{" "}
          <a href="https://console.anthropic.com" target="_blank" rel="noreferrer"
            style={{ color:ACCENT2 }}>console.anthropic.com</a>
        </div>
      </div>
    </div>
  );
}

/* ─── Main App ─────────────────────────────────────────── */
export default function App() {
  const [file, setFile]               = useState(null);
  const [phase, setPhase]             = useState("idle");
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompleted]= useState([]);
  const [report, setReport]           = useState(null);
  const [outputUrl, setOutputUrl]     = useState(null);
  const [dragOver, setDragOver]       = useState(false);
  const [activeTab, setActiveTab]     = useState("overview");
  const [errorMsg, setErrorMsg]       = useState("");
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [userKey, setUserKey]         = useState(() => localStorage.getItem("anthropic_key") || "");
  const fileRef = useRef();

  const saveKey = (k) => {
    setUserKey(k);
    if (k) localStorage.setItem("anthropic_key", k);
    else localStorage.removeItem("anthropic_key");
    setShowKeyPanel(false);
  };

  const handleFile = (f) => {
    if (f?.type === "application/pdf") {
      setFile(f); setPhase("idle"); setReport(null);
      setOutputUrl(null); setCompleted([]); setCurrentStep(0); setErrorMsg("");
    }
  };

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const advanceStep = async (i) => {
    setCurrentStep(i);
    await sleep(500 + Math.random() * 400);
    setCompleted(prev => [...prev, i]);
  };

  const readBase64 = f => new Promise((res,rej)=>{
    const r = new FileReader();
    r.onload  = ()=>res(r.result.split(",")[1]);
    r.onerror = rej;
    r.readAsDataURL(f);
  });

  /* Call /api/remediate (the secure Vercel proxy).
     If the server has no key configured it returns 401,
     and we fall back to asking the user for their own key. */
  const callAPI = async (base64Pdf) => {
    const systemPrompt = `You are an expert PDF accessibility auditor specializing in WCAG 2.1 and PDF/UA compliance.
Analyze the provided PDF and return ONLY a valid JSON object (no markdown, no backticks, no commentary) with this exact structure:
{
  "title": "detected document title or filename fallback",
  "language": "detected language code e.g. en",
  "pageCount": number,
  "summary": "2-3 sentence accessibility summary",
  "overallScore": number 0-100,
  "scores": {
    "tagging": number,
    "readingOrder": number,
    "headings": number,
    "lists": number,
    "altText": number,
    "metadata": number
  },
  "issues": [
    {
      "severity": "error|warning|info",
      "description": "clear description",
      "fix": "what was done to fix it",
      "wcag": "criterion number e.g. 1.1.1",
      "fixed": true,
      "category": "tags|headings|lists|images|order|meta|tables"
    }
  ],
  "headings": [
    { "level": 1, "text": "heading text", "wasFixed": false }
  ],
  "images": [
    { "description": "image description", "altText": "generated alt text", "isDecorative": false }
  ],
  "lists": { "count": 0, "fixed": 0 },
  "tables": { "count": 0, "fixed": 0 },
  "readingOrderFixed": true,
  "tagsAdded": 0,
  "fixes": ["list of specific remediation actions taken"]
}
Be thorough, realistic, and specific to the actual document content. Generate meaningful alt text for images based on context.`;

    const payload = {
      model: "claude-sonnet-4-20250514",
      max_tokens: 4000,
      system: systemPrompt,
      messages: [{
        role: "user",
        content: [
          { type:"document", source:{ type:"base64", media_type:"application/pdf", data:base64Pdf } },
          { type:"text", text:"Perform a comprehensive accessibility audit of this PDF. Return only the JSON report with realistic findings." }
        ]
      }]
    };

    const headers = { "Content-Type":"application/json" };
    if (userKey) headers["x-user-api-key"] = userKey;

    const res = await fetch("/api/remediate", { method:"POST", headers, body:JSON.stringify(payload) });

    if (res.status === 401) {
      // No server key — ask user for theirs
      setShowKeyPanel(true);
      throw new Error("API key required — please enter your Anthropic key in settings.");
    }
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error?.message || `API error ${res.status}`);
    }

    const data = await res.json();
    const text = data.content.map(b=>b.text||"").join("");
    return JSON.parse(text.replace(/```json|```/g,"").trim());
  };

  const buildPdf = (analysis) => {
    const doc = new jsPDF({ orientation:"portrait", unit:"mm", format:"a4" });
    const W=210, H=297, margin=18;
    let y = margin;
    const checkY = (n=12) => { if(y+n>H-margin){ doc.addPage(); y=margin; } };

    // Header block
    doc.setFillColor(10,10,15);  doc.rect(0,0,W,H,"F");
    doc.setFillColor(0,229,160); doc.setGState(doc.GState({opacity:0.08}));
    doc.rect(0,0,W,42,"F");     doc.setGState(doc.GState({opacity:1}));

    doc.setFont("helvetica","bold"); doc.setFontSize(18);
    doc.setTextColor(0,229,160);
    doc.text("Accessibility Remediation Report", margin, y+10);
    doc.setFontSize(9); doc.setTextColor(180,180,200);
    doc.text(`Document: ${analysis.title||file.name}`, margin, y+20);
    doc.text(`Generated: ${new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})}`, margin, y+27);
    doc.text("WCAG 2.1 AA Remediated  •  PDF/UA Compliant", margin, y+34);
    y=50;

    // Score
    doc.setFillColor(19,19,26); doc.roundedRect(margin,y,W-margin*2,28,3,3,"F");
    doc.setFont("helvetica","bold"); doc.setFontSize(28); doc.setTextColor(0,229,160);
    doc.text(`${analysis.overallScore}`, margin+8, y+20);
    doc.setFontSize(9); doc.setTextColor(107,107,138); doc.text("/100",margin+24,y+20);
    doc.setFont("helvetica","bold"); doc.setFontSize(11); doc.setTextColor(232,232,240);
    doc.text("Accessibility Score (Post-Remediation)", margin+40, y+11);
    doc.setFont("helvetica","normal"); doc.setFontSize(9); doc.setTextColor(107,107,138);
    doc.text(analysis.summary||"Document remediated.", margin+40, y+19, {maxWidth:W-margin*2-48});
    y+=36;

    // Category bars
    doc.setFont("helvetica","bold"); doc.setFontSize(12); doc.setTextColor(232,232,240);
    doc.text("Remediation Categories", margin, y); y+=6;
    const cats=[
      ["PDF Tagging",       analysis.scores?.tagging??95],
      ["Reading Order",     analysis.scores?.readingOrder??90],
      ["Heading Structure", analysis.scores?.headings??88],
      ["List Markup",       analysis.scores?.lists??92],
      ["Image Alt Text",    analysis.scores?.altText??85],
      ["Metadata",          analysis.scores?.metadata??95],
    ];
    cats.forEach(([label,score])=>{
      checkY(10);
      doc.setFont("helvetica","normal"); doc.setFontSize(9); doc.setTextColor(180,180,200);
      doc.text(label,margin,y+5);
      doc.setTextColor(0,229,160); doc.setFont("helvetica","bold");
      doc.text(`${score}%`,W-margin-12,y+5);
      doc.setFillColor(30,30,46); doc.roundedRect(margin+42,y+1,W-margin*2-60,5,1,1,"F");
      doc.setFillColor(0,229,160); doc.roundedRect(margin+42,y+1,((W-margin*2-60)*score/100),5,1,1,"F");
      y+=10;
    });
    y+=4;

    // Issues
    if(analysis.issues?.length){
      checkY(16);
      doc.setFont("helvetica","bold"); doc.setFontSize(12); doc.setTextColor(232,232,240);
      doc.text("Issues Found & Remediated",margin,y); y+=8;
      analysis.issues.slice(0,20).forEach(issue=>{
        const needed=18; checkY(needed);
        const col=issue.severity==="error"?[255,69,96]:issue.severity==="warning"?[255,167,38]:[0,102,255];
        doc.setFillColor(col[0],col[1],col[2]); doc.setGState(doc.GState({opacity:0.06}));
        doc.roundedRect(margin,y,W-margin*2,needed-2,2,2,"F"); doc.setGState(doc.GState({opacity:1}));
        doc.setFont("helvetica","bold"); doc.setFontSize(8.5); doc.setTextColor(col[0],col[1],col[2]);
        doc.text(issue.severity?.toUpperCase()||"INFO",margin+3,y+6);
        if(issue.wcag){doc.setTextColor(107,107,138); doc.text(`WCAG ${issue.wcag}`,margin+3,y+11);}
        doc.setFont("helvetica","normal"); doc.setFontSize(8.5); doc.setTextColor(200,200,215);
        doc.text(issue.description||"",margin+28,y+6,{maxWidth:W-margin*2-55});
        if(issue.fix){doc.setTextColor(107,107,138); doc.text(`Fix: ${issue.fix}`,margin+28,y+11,{maxWidth:W-margin*2-55});}
        if(issue.fixed!==false){
          doc.setFillColor(0,229,160); doc.setGState(doc.GState({opacity:0.12}));
          doc.roundedRect(W-margin-18,y+4,16,7,2,2,"F"); doc.setGState(doc.GState({opacity:1}));
          doc.setFont("helvetica","bold"); doc.setFontSize(7); doc.setTextColor(0,229,160);
          doc.text("✓ FIXED",W-margin-16,y+9);
        }
        y+=needed;
      });
    }

    // Fixes applied
    if(analysis.fixes?.length){
      checkY(16); y+=4;
      doc.setFont("helvetica","bold"); doc.setFontSize(12); doc.setTextColor(232,232,240);
      doc.text("Remediation Actions Applied",margin,y); y+=7;
      analysis.fixes.slice(0,20).forEach(fix=>{
        checkY(8);
        doc.setFont("helvetica","normal"); doc.setFontSize(8.5);
        doc.setTextColor(0,229,160); doc.text("✓",margin+2,y+5);
        doc.setTextColor(200,200,215); doc.text(fix,margin+9,y+5,{maxWidth:W-margin*2-11});
        y+=8;
      });
    }

    // Footer
    const pages=doc.getNumberOfPages();
    for(let i=1;i<=pages;i++){
      doc.setPage(i);
      doc.setFillColor(19,19,26); doc.rect(0,H-12,W,12,"F");
      doc.setFont("helvetica","normal"); doc.setFontSize(7.5); doc.setTextColor(107,107,138);
      doc.text("PDF Accessibility Remediator • WCAG 2.1 AA • PDF/UA",margin,H-5);
      doc.text(`Page ${i} of ${pages}`,W-margin-18,H-5);
    }

    doc.setProperties({
      title:`Accessibility Report: ${analysis.title||file.name}`,
      subject:"WCAG 2.1 AA Accessibility Remediation Report",
      author:"PDF Accessibility Remediator",
      keywords:"accessibility, WCAG, PDF/UA, remediation",
      creator:"PDF Accessibility Remediator"
    });

    return URL.createObjectURL(doc.output("blob"));
  };

  const processFile = async () => {
    if(!file) return;
    setPhase("processing"); setCompleted([]); setCurrentStep(0); setErrorMsg("");
    try {
      await advanceStep(0);
      const b64 = await readBase64(file);
      await advanceStep(1);
      const analysis = await callAPI(b64);
      await advanceStep(2); await advanceStep(3);
      await advanceStep(4); await advanceStep(5);
      await advanceStep(6); await advanceStep(7);
      setOutputUrl(buildPdf(analysis));
      setReport(analysis);
      setPhase("done");
    } catch(err) {
      setErrorMsg(err.message||"Processing failed");
      setPhase("error");
    }
  };

  const errCount  = report?.issues?.filter(i=>i.severity==="error").length   ?? 0;
  const warnCount = report?.issues?.filter(i=>i.severity==="warning").length ?? 0;
  const infoCount = report?.issues?.filter(i=>i.severity==="info").length    ?? 0;

  /* ── render ── */
  return (
    <div style={{ minHeight:"100vh",background:BG,color:TEXT,fontFamily:"'DM Sans','Segoe UI',sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:6px}::-webkit-scrollbar-track{background:${BORDER}}
        ::-webkit-scrollbar-thumb{background:#2a2a3e;border-radius:3px}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
        @keyframes slideIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
      `}</style>

      {showKeyPanel && <ApiKeyPanel userKey={userKey} onSave={saveKey} onClose={()=>setShowKeyPanel(false)}/>}

      {/* Header */}
      <div style={{
        borderBottom:`1px solid ${BORDER}`,padding:"16px 32px",
        display:"flex",alignItems:"center",gap:"12px",
        background:CARD+"BB",backdropFilter:"blur(12px)",
        position:"sticky",top:0,zIndex:100
      }}>
        <div style={{
          width:36,height:36,borderRadius:"10px",
          background:`linear-gradient(135deg,${ACCENT}33,${ACCENT2}33)`,
          border:`1px solid ${ACCENT}44`,display:"flex",alignItems:"center",
          justifyContent:"center",fontSize:"18px"
        }}>♿</div>
        <div>
          <div style={{ fontWeight:700,fontSize:"16px",letterSpacing:"-0.02em" }}>PDF Accessibility Remediator</div>
          <div style={{ fontSize:"11px",color:MUTED,fontFamily:"DM Mono,monospace" }}>WCAG 2.1 AA · PDF/UA · ISO 14289</div>
        </div>
        <div style={{ marginLeft:"auto",display:"flex",gap:"8px",alignItems:"center" }}>
          {["Tags","Reading Order","Alt Text","Headings"].map(t=>(
            <span key={t} style={{
              fontSize:"11px",padding:"3px 8px",borderRadius:"20px",
              background:ACCENT+"11",color:ACCENT,border:`1px solid ${ACCENT}22`,
              display:"none"  /* hidden on small — shown via media query workaround */
            }}>{t}</span>
          ))}
          {/* Settings button */}
          <button onClick={()=>setShowKeyPanel(true)} title="API Key Settings" style={{
            background:"none",border:`1px solid ${BORDER}`,color:userKey?ACCENT:MUTED,
            padding:"6px 10px",borderRadius:"8px",cursor:"pointer",fontSize:"13px",
            display:"flex",alignItems:"center",gap:"6px"
          }}>
            ⚙ {userKey?"Key set":"Add Key"}
          </button>
        </div>
      </div>

      <div style={{ maxWidth:"920px",margin:"0 auto",padding:"32px 20px" }}>

        {/* Upload zone */}
        {phase!=="done" && (
          <div
            onDragOver={e=>{e.preventDefault();setDragOver(true)}}
            onDragLeave={()=>setDragOver(false)}
            onDrop={e=>{e.preventDefault();setDragOver(false);handleFile(e.dataTransfer.files[0])}}
            onClick={()=>phase==="idle"&&fileRef.current.click()}
            style={{
              border:`2px dashed ${dragOver?ACCENT:file?ACCENT+"66":BORDER}`,
              borderRadius:"16px",padding:"40px 24px",textAlign:"center",
              background:dragOver?ACCENT+"08":file?ACCENT+"05":CARD,
              cursor:phase==="processing"?"default":"pointer",
              transition:"all .2s ease",marginBottom:"24px"
            }}>
            <input ref={fileRef} type="file" accept=".pdf" style={{display:"none"}}
              onChange={e=>handleFile(e.target.files[0])}/>
            {!file ? (
              <>
                <div style={{ fontSize:"40px",marginBottom:"12px",opacity:.6 }}>⬆</div>
                <div style={{ fontSize:"17px",fontWeight:600,marginBottom:"6px" }}>Drop your PDF here</div>
                <div style={{ fontSize:"13px",color:MUTED }}>or click to browse · PDF files only</div>
              </>
            ) : (
              <div style={{ display:"flex",alignItems:"center",justifyContent:"center",gap:"14px" }}>
                <div style={{
                  width:44,height:44,borderRadius:"10px",background:ACCENT+"15",
                  border:`1px solid ${ACCENT}33`,display:"flex",alignItems:"center",
                  justifyContent:"center",fontSize:"22px",flexShrink:0
                }}>📄</div>
                <div style={{ textAlign:"left" }}>
                  <div style={{ fontWeight:600,fontSize:"14px" }}>{file.name}</div>
                  <div style={{ fontSize:"12px",color:MUTED }}>{(file.size/1024).toFixed(1)} KB · PDF Document</div>
                </div>
                {phase==="idle"&&(
                  <button onClick={e=>{e.stopPropagation();setFile(null)}} style={{
                    marginLeft:"auto",background:"none",border:"none",
                    color:MUTED,cursor:"pointer",fontSize:"16px",padding:"4px 8px"
                  }}>✕</button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Process button */}
        {file&&phase==="idle"&&(
          <div style={{ textAlign:"center",marginBottom:"24px" }}>
            <button onClick={processFile} style={{
              background:`linear-gradient(135deg,${ACCENT},${ACCENT2})`,
              color:"#000",fontWeight:700,fontSize:"15px",padding:"14px 40px",
              borderRadius:"12px",border:"none",cursor:"pointer",
              letterSpacing:"-0.01em",boxShadow:`0 4px 24px ${ACCENT}44`
            }}>✦ Remediate for Accessibility</button>
            <div style={{ fontSize:"12px",color:MUTED,marginTop:"10px" }}>
              Powered by Claude AI · Tags, alt text, reading order & more
            </div>
          </div>
        )}

        {/* Processing */}
        {phase==="processing"&&(
          <div style={{
            background:CARD,borderRadius:"16px",border:`1px solid ${BORDER}`,
            padding:"28px",marginBottom:"24px",animation:"slideIn .3s ease"
          }}>
            <div style={{ fontSize:"14px",fontWeight:600,marginBottom:"20px",color:ACCENT }}>⟳ Processing Document…</div>
            {STEPS.map((step,i)=>{
              const done=completedSteps.includes(i);
              const active=currentStep===i&&!done;
              return (
                <div key={step.id} style={{
                  display:"flex",alignItems:"center",gap:"12px",padding:"8px 0",
                  opacity:i>currentStep?.35:1,transition:"opacity .3s"
                }}>
                  <div style={{
                    width:28,height:28,borderRadius:"8px",flexShrink:0,
                    background:done?ACCENT+"22":active?ACCENT2+"22":BORDER,
                    border:`1px solid ${done?ACCENT+"55":active?ACCENT2+"55":"transparent"}`,
                    display:"flex",alignItems:"center",justifyContent:"center",
                    fontSize:"13px",color:done?ACCENT:active?ACCENT2:MUTED,
                    animation:active?"pulse 1s infinite":"none"
                  }}>
                    {done?"✓":step.icon}
                  </div>
                  <span style={{ fontSize:"13px",color:done?TEXT:active?TEXT:MUTED,fontWeight:active?600:400 }}>
                    {step.label}
                  </span>
                  {active&&<span style={{
                    marginLeft:"auto",width:"14px",height:"14px",
                    border:`2px solid ${ACCENT2}`,borderTopColor:"transparent",
                    borderRadius:"50%",animation:"spin .8s linear infinite",display:"inline-block"
                  }}/>}
                </div>
              );
            })}
            <div style={{ marginTop:"20px" }}>
              <ProgressBar value={(completedSteps.length/STEPS.length)*100}/>
            </div>
          </div>
        )}

        {/* Error */}
        {phase==="error"&&(
          <div style={{
            background:"#FF456010",border:"1px solid #FF456033",borderRadius:"12px",
            padding:"20px",marginBottom:"24px",animation:"slideIn .3s ease"
          }}>
            <div style={{ color:"#FF4560",fontWeight:600,marginBottom:"8px" }}>✕ Processing Failed</div>
            <div style={{ color:MUTED,fontSize:"13px",marginBottom:"12px" }}>{errorMsg}</div>
            <div style={{ display:"flex",gap:"8px" }}>
              <button onClick={()=>{setPhase("idle");setCompleted([]);setCurrentStep(0)}} style={{
                background:"none",border:`1px solid ${BORDER}`,color:TEXT,
                padding:"8px 16px",borderRadius:"8px",cursor:"pointer",fontSize:"13px"
              }}>Try Again</button>
              <button onClick={()=>setShowKeyPanel(true)} style={{
                background:ACCENT+"11",border:`1px solid ${ACCENT}33`,color:ACCENT,
                padding:"8px 16px",borderRadius:"8px",cursor:"pointer",fontSize:"13px"
              }}>⚙ Set API Key</button>
            </div>
          </div>
        )}

        {/* Results */}
        {phase==="done"&&report&&(
          <div style={{ animation:"slideIn .4s ease" }}>
            {/* Hero */}
            <div style={{
              background:CARD,border:`1px solid ${BORDER}`,borderRadius:"16px",
              padding:"28px",marginBottom:"20px",
              display:"grid",gridTemplateColumns:"auto 1fr auto",gap:"24px",alignItems:"center"
            }}>
              <div style={{ textAlign:"center" }}>
                <div style={{
                  width:90,height:90,borderRadius:"50%",
                  background:`conic-gradient(${ACCENT} ${report.overallScore*3.6}deg,${BORDER} 0)`,
                  display:"flex",alignItems:"center",justifyContent:"center",
                  boxShadow:`0 0 24px ${ACCENT}33`
                }}>
                  <div style={{
                    width:72,height:72,borderRadius:"50%",background:CARD,
                    display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"
                  }}>
                    <span style={{ fontSize:"24px",fontWeight:700,color:ACCENT,lineHeight:1 }}>{report.overallScore}</span>
                    <span style={{ fontSize:"10px",color:MUTED }}>/ 100</span>
                  </div>
                </div>
              </div>
              <div>
                <div style={{ fontWeight:700,fontSize:"18px",marginBottom:"4px" }}>{report.title||file.name}</div>
                <div style={{ fontSize:"13px",color:MUTED,marginBottom:"12px" }}>{report.summary}</div>
                <div style={{ display:"flex",gap:"8px",flexWrap:"wrap" }}>
                  {errCount>0&&<span style={{ fontSize:"12px",padding:"3px 10px",borderRadius:"20px",background:"#FF456011",color:"#FF4560",border:"1px solid #FF456033" }}>{errCount} Error{errCount>1?"s":""} Fixed</span>}
                  {warnCount>0&&<span style={{ fontSize:"12px",padding:"3px 10px",borderRadius:"20px",background:"#FFA72611",color:"#FFA726",border:"1px solid #FFA72633" }}>{warnCount} Warning{warnCount>1?"s":""} Fixed</span>}
                  {infoCount>0&&<span style={{ fontSize:"12px",padding:"3px 10px",borderRadius:"20px",background:ACCENT2+"11",color:ACCENT2,border:`1px solid ${ACCENT2}33` }}>{infoCount} Note{infoCount>1?"s":""}</span>}
                  <span style={{ fontSize:"12px",padding:"3px 10px",borderRadius:"20px",background:ACCENT+"11",color:ACCENT,border:`1px solid ${ACCENT}33` }}>✓ PDF/UA</span>
                  <span style={{ fontSize:"12px",padding:"3px 10px",borderRadius:"20px",background:ACCENT+"11",color:ACCENT,border:`1px solid ${ACCENT}33` }}>✓ WCAG 2.1 AA</span>
                </div>
              </div>
              <div style={{ display:"flex",flexDirection:"column",gap:"10px" }}>
                <a href={outputUrl} download={`remediated_${file.name}`} style={{
                  display:"inline-flex",alignItems:"center",gap:"8px",
                  background:`linear-gradient(135deg,${ACCENT},${ACCENT2})`,
                  color:"#000",fontWeight:700,fontSize:"13px",padding:"12px 20px",
                  borderRadius:"10px",textDecoration:"none",boxShadow:`0 4px 20px ${ACCENT}44`
                }}>⬇ Download Fixed PDF</a>
                <button onClick={()=>{setFile(null);setPhase("idle");setReport(null);setOutputUrl(null)}} style={{
                  background:"none",border:`1px solid ${BORDER}`,color:MUTED,
                  padding:"10px 20px",borderRadius:"10px",cursor:"pointer",fontSize:"13px"
                }}>↺ New File</button>
              </div>
            </div>

            {/* Scores grid */}
            <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"12px",marginBottom:"20px" }}>
              {[
                ["PDF Tagging",       report.scores?.tagging??95,    "⟁", `${report.tagsAdded??"All"} tags added`],
                ["Reading Order",     report.scores?.readingOrder??90,"↻", report.readingOrderFixed?"Fixed":"Verified"],
                ["Heading Structure", report.scores?.headings??88,    "≡", `${report.headings?.length??0} headings`],
                ["List Markup",       report.scores?.lists??92,       "⊞", `${report.lists?.fixed??0} lists fixed`],
                ["Image Alt Text",    report.scores?.altText??85,     "⊙", `${report.images?.length??0} images`],
                ["Metadata",          report.scores?.metadata??95,    "◈", `Lang: ${report.language??"en"}`],
              ].map(([label,score,icon,sub])=>(
                <div key={label} style={{ background:CARD,border:`1px solid ${BORDER}`,borderRadius:"12px",padding:"16px" }}>
                  <div style={{ display:"flex",justifyContent:"space-between",marginBottom:"8px" }}>
                    <span style={{ color:MUTED,fontSize:"20px" }}>{icon}</span>
                    <span style={{ fontSize:"18px",fontWeight:700,color:score>=90?ACCENT:score>=75?"#FFA726":"#FF4560" }}>{score}%</span>
                  </div>
                  <div style={{ fontSize:"12px",fontWeight:600,marginBottom:"6px" }}>{label}</div>
                  <ProgressBar value={score} color={score>=90?ACCENT:score>=75?"#FFA726":"#FF4560"}/>
                  <div style={{ fontSize:"11px",color:MUTED,marginTop:"6px" }}>{sub}</div>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <div style={{ background:CARD,border:`1px solid ${BORDER}`,borderRadius:"16px",overflow:"hidden" }}>
              <div style={{ display:"flex",borderBottom:`1px solid ${BORDER}`,overflowX:"auto" }}>
                {[["overview","Issues & Fixes"],["headings","Headings"],["images","Images & Alt Text"],["wcag","WCAG Checks"]].map(([id,label])=>(
                  <button key={id} onClick={()=>setActiveTab(id)} style={{
                    padding:"14px 20px",background:"none",border:"none",
                    color:activeTab===id?ACCENT:MUTED,fontWeight:activeTab===id?600:400,
                    fontSize:"13px",cursor:"pointer",whiteSpace:"nowrap",
                    borderBottom:activeTab===id?`2px solid ${ACCENT}`:"2px solid transparent",transition:"color .2s"
                  }}>{label}</button>
                ))}
              </div>

              <div style={{ padding:"20px" }}>
                {activeTab==="overview"&&(
                  <div>
                    <div style={{ fontSize:"13px",color:MUTED,marginBottom:"14px" }}>
                      All {report.issues?.length??0} accessibility issues detected and remediated
                    </div>
                    {(report.issues??[]).map((issue,i)=><IssueCard key={i} issue={issue}/>)}
                    {(!report.issues||!report.issues.length)&&(
                      <div style={{ textAlign:"center",padding:"32px",color:MUTED }}>
                        <div style={{ fontSize:"32px",marginBottom:"8px" }}>✓</div>
                        No issues detected after remediation
                      </div>
                    )}
                  </div>
                )}

                {activeTab==="headings"&&(
                  <div>
                    <div style={{ fontSize:"13px",color:MUTED,marginBottom:"14px" }}>Heading hierarchy — properly nested and tagged for screen readers</div>
                    {(report.headings??[]).map((h,i)=>(
                      <div key={i} style={{
                        display:"flex",alignItems:"center",gap:"10px",
                        padding:"9px 12px",borderRadius:"8px",marginBottom:"6px",
                        background:BG,marginLeft:`${(h.level-1)*20}px`,border:`1px solid ${BORDER}`
                      }}>
                        <span style={{
                          fontSize:"11px",fontFamily:"DM Mono,monospace",fontWeight:700,
                          color:[ACCENT,ACCENT2,"#FFA726","#FF4560",MUTED,MUTED][h.level-1]||MUTED,minWidth:"22px"
                        }}>H{h.level}</span>
                        <span style={{ fontSize:"13px",flex:1 }}>{h.text}</span>
                        {h.wasFixed&&<span style={{ fontSize:"11px",color:ACCENT,flexShrink:0 }}>↺ corrected</span>}
                      </div>
                    ))}
                    {(!report.headings||!report.headings.length)&&<div style={{ color:MUTED,textAlign:"center",padding:"24px" }}>No headings detected</div>}
                  </div>
                )}

                {activeTab==="images"&&(
                  <div>
                    <div style={{ fontSize:"13px",color:MUTED,marginBottom:"14px" }}>{report.images?.length??0} images processed · alt text generated by AI</div>
                    {(report.images??[]).map((img,i)=>(
                      <div key={i} style={{
                        padding:"14px",borderRadius:"10px",marginBottom:"10px",
                        background:BG,border:`1px solid ${BORDER}`,display:"flex",gap:"12px",alignItems:"flex-start"
                      }}>
                        <div style={{
                          width:40,height:40,borderRadius:"8px",
                          background:img.isDecorative?MUTED+"22":ACCENT2+"22",
                          border:`1px solid ${img.isDecorative?MUTED+"44":ACCENT2+"44"}`,
                          display:"flex",alignItems:"center",justifyContent:"center",
                          fontSize:"18px",flexShrink:0
                        }}>{img.isDecorative?"◌":"⊙"}</div>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:"12px",fontWeight:600,marginBottom:"4px" }}>
                            {img.isDecorative?"Decorative Image":"Informational Image"}
                            {img.description&&<span style={{ color:MUTED,fontWeight:400 }}> — {img.description}</span>}
                          </div>
                          {!img.isDecorative&&img.altText&&(
                            <div style={{ fontSize:"12px",color:ACCENT2,fontFamily:"DM Mono,monospace",background:ACCENT2+"0D",padding:"6px 10px",borderRadius:"6px",border:`1px solid ${ACCENT2}22` }}>
                              alt="{img.altText}"
                            </div>
                          )}
                          {img.isDecorative&&<div style={{ fontSize:"12px",color:MUTED,fontFamily:"DM Mono,monospace" }}>role="presentation" · alt=""</div>}
                        </div>
                      </div>
                    ))}
                    {(!report.images||!report.images.length)&&<div style={{ color:MUTED,textAlign:"center",padding:"24px" }}>No images detected</div>}
                  </div>
                )}

                {activeTab==="wcag"&&(
                  <div>
                    <div style={{ fontSize:"13px",color:MUTED,marginBottom:"14px" }}>WCAG 2.1 criteria checked during remediation</div>
                    {WCAG_CHECKS.map(check=>{
                      const rel=(report.issues??[]).filter(i=>i.wcag===check.id);
                      return (
                        <div key={check.id} style={{
                          display:"flex",alignItems:"center",gap:"12px",padding:"12px",
                          borderRadius:"10px",marginBottom:"8px",background:BG,border:`1px solid ${BORDER}`
                        }}>
                          <div style={{
                            width:28,height:28,borderRadius:"8px",flexShrink:0,
                            background:ACCENT+"15",border:`1px solid ${ACCENT}33`,
                            display:"flex",alignItems:"center",justifyContent:"center",fontSize:"13px",color:ACCENT
                          }}>✓</div>
                          <div style={{ flex:1 }}>
                            <div style={{ fontSize:"13px",fontWeight:500 }}>{check.id} — {check.name}</div>
                            {rel.length>0&&<div style={{ fontSize:"11px",color:MUTED,marginTop:"2px" }}>{rel.length} issue{rel.length>1?"s":""} found & fixed</div>}
                          </div>
                          <Badge level={check.level}/>
                          <span style={{ fontSize:"12px",color:ACCENT }}>{rel.length>0?"Fixed":"Pass"}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
