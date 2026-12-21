import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clipboard,
  Clock3,
  FileText,
  Flag,
  Lightbulb,
  ListChecks,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
const emptyTask = () => ({ id: crypto.randomUUID(), title: "", description: "", status: "In Progress", hours: "", comments: "" });
const initialTasks = [{ id: crypto.randomUUID(), title: "", description: "", status: "In Progress", hours: "", comments: "" }];

const statusStyles = {
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "In Progress": "bg-blue-50 text-blue-700 ring-blue-200",
  Blocked: "bg-rose-50 text-rose-700 ring-rose-200",
};

function FieldLabel({ children, optional }) {
  return (
    <label className="mb-1.5 block text-[12px] font-semibold tracking-[.01em] text-slate-600">
      {children} {optional && <span className="font-normal text-slate-400">· optional</span>}
    </label>
  );
}

function TextField({ label, optional, className = "", ...props }) {
  return (
    <div className={className}>
      <FieldLabel optional={optional}>{label}</FieldLabel>
      <input className="field-control" {...props} />
    </div>
  );
}

function TextAreaField({ label, optional, rows = 3, ...props }) {
  return (
    <div>
      <FieldLabel optional={optional}>{label}</FieldLabel>
      <textarea rows={rows} className="field-control resize-y" {...props} />
    </div>
  );
}

function SectionHeading({ icon: Icon, number, title, detail }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-blue-50 text-blue-600">
        <Icon size={16} strokeWidth={2} />
      </div>
      <div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[.13em] text-blue-600">0{number}</span>
          <h2 className="font-heading text-[15px] font-bold text-slate-800">{title}</h2>
        </div>
        <p className="mt-0.5 text-xs text-slate-400">{detail}</p>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, unit, tone }) {
  const tones = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };
  return (
    <div className="stat-card">
      <div className={`mb-3 flex h-8 w-8 items-center justify-center rounded-lg ${tones[tone]}`}><Icon size={16} /></div>
      <div className="flex items-baseline gap-1">
        <span className="font-heading text-[23px] font-extrabold leading-none text-slate-800">{value}</span>
        {unit && <span className="text-[11px] font-medium text-slate-400">{unit}</span>}
      </div>
      <div className="mt-1.5 text-[11px] font-medium text-slate-500">{label}</div>
    </div>
  );
}

function readableDate(value) {
  if (!value) return "Date not selected";
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

function reportText(data, tasks) {
  const lines = [
    "END-OF-DAY WORK REPORT",
    "========================================",
    "",
    "EMPLOYEE INFORMATION",
    `Name: ${data.name.trim() || "Not provided"}`,
    `Team / Department: ${data.team.trim() || "Not specified"}`,
    `Date: ${readableDate(data.date)}`,
    "",
    "TASKS COMPLETED",
  ];
  const sections = [
    ["Completed", "TASKS COMPLETED"],
    ["In Progress", "TASKS IN PROGRESS"],
    ["Blocked", "BLOCKERS AND DEPENDENCIES"],
  ];
  sections.forEach(([status, heading], index) => {
    if (index > 0) lines.push("", heading);
    const matches = tasks.filter((task) => task.status === status && task.title.trim());
    if (!matches.length) lines.push("• None reported");
    matches.forEach((task) => {
      lines.push(`• ${task.title.trim()}${task.hours ? ` — ${task.hours} ${Number(task.hours) === 1 ? "hour" : "hours"}` : ""}`);
      if (task.description.trim()) lines.push(`  ${task.description.trim()}`);
      if (task.comments.trim()) lines.push(`  Update: ${task.comments.trim()}`);
    });
  });
  if (data.managerBlockers?.trim()) lines.push(`• Manager assistance: ${data.managerBlockers.trim()}`);
  lines.push("", "DAILY ACHIEVEMENTS");
  lines.push(data.achievements.trim() || "• No highlights added");
  lines.push("", "CHALLENGES ENCOUNTERED");
  lines.push(data.challenges.trim() || "• None reported");
  lines.push("", `TOTAL HOURS SPENT: ${tasks.reduce((sum, task) => sum + (Number(task.hours) || 0), 0).toFixed(1)}`);
  lines.push("", "TOMORROW'S PRIORITIES");
  lines.push(data.priorities.trim() || "• No priorities added");
  return lines.join("\n");
}

function ReportSection({ icon: Icon, title, children, className = "" }) {
  return (
    <section className={`report-section ${className}`}>
      <h3 className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.13em] text-slate-400">
        <Icon size={13} className="text-blue-500" />{title}
      </h3>
      {children}
    </section>
  );
}

function App() {
  const [employee, setEmployee] = useState({ name: "", date: today, team: "" });
  const [tasks, setTasks] = useState(initialTasks);
  const [notes, setNotes] = useState({ achievements: "", challenges: "", priorities: "" });
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState("");

  const counts = useMemo(() => ({
    hours: tasks.reduce((sum, task) => sum + (Number(task.hours) || 0), 0),
    completed: tasks.filter((task) => task.status === "Completed" && task.title.trim()).length,
    progress: tasks.filter((task) => task.status === "In Progress" && task.title.trim()).length,
    blocked: tasks.filter((task) => task.status === "Blocked" && task.title.trim()).length,
  }), [tasks]);

  const validTasks = tasks.filter((task) => task.title.trim());
  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  function updateTask(id, key, value) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, [key]: value } : task));
    if (key === "title" && value.trim()) setErrors((current) => ({ ...current, [id]: "" }));
  }

  function addTask() {
    setTasks((current) => [...current, emptyTask()]);
  }

  function removeTask(id) {
    setTasks((current) => current.length > 1 ? current.filter((task) => task.id !== id) : [emptyTask()]);
    setErrors((current) => { const next = { ...current }; delete next[id]; return next; });
  }

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(reportText({ ...employee, ...notes }, validTasks));
      notify("Report copied to clipboard");
    } catch {
      notify("Clipboard access unavailable. Please use Download TXT instead.");
    }
  }

  function downloadText() {
    const blob = new Blob([reportText({ ...employee, ...notes }, validTasks)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `work-report-${employee.date || today}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    notify("Text report downloaded");
  }

  async function downloadPdf() {
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const margin = 18;
    const pageWidth = pdf.internal.pageSize.getWidth();
    let y = 22;
    pdf.setFillColor(36, 90, 190);
    pdf.roundedRect(margin, 17, 8, 8, 2, 2, "F");
    pdf.setTextColor(36, 90, 190);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text("DAYBOOK  /  DAILY UPDATE", margin + 12, 22.5);
    pdf.setTextColor(25, 39, 62);
    pdf.setFontSize(19);
    pdf.text("End-of-Day Work Report", margin, y + 14);
    pdf.setTextColor(105, 117, 137);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.text(`${employee.name.trim() || "Employee"}  ·  ${readableDate(employee.date)}`, margin, y + 22);
    y += 33;
    pdf.setDrawColor(225, 231, 240);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 9;
    const report = reportText({ ...employee, ...notes }, validTasks).split("\n").slice(4);
    report.forEach((line) => {
      const isHeading = line && line === line.toUpperCase() && !line.startsWith("•") && !line.startsWith("  ");
      const wrapped = pdf.splitTextToSize(line || " ", pageWidth - margin * 2);
      const lineHeight = isHeading ? 6 : 5;
      if (y + wrapped.length * lineHeight > 277) {
        pdf.addPage();
        y = 20;
      }
      if (isHeading) {
        y += 2;
        pdf.setTextColor(36, 90, 190);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9);
      } else {
        pdf.setTextColor(55, 66, 83);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);
      }
      pdf.text(wrapped, margin, y);
      y += wrapped.length * lineHeight;
    });
    pdf.save(`work-report-${employee.date || today}.pdf`);
    notify("PDF report downloaded");
  }

  function validateAndPrint() {
    const nextErrors = {};
    if (!employee.name.trim()) nextErrors.name = "Please enter your name.";
    tasks.forEach((task) => {
      if (!task.title.trim()) nextErrors[task.id] = "Add a task title or remove this task.";
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      notify("Please complete the required fields first");
      document.querySelector("[name='employee-name']")?.focus();
      return;
    }
    window.print();
  }

  function clearForm() {
    setEmployee({ name: "", date: today, team: "" });
    setTasks([emptyTask()]);
    setNotes({ achievements: "", challenges: "", priorities: "" });
    setErrors({});
    notify("A fresh report is ready");
  }

  const displayTasks = tasks.filter((task) => task.title.trim());

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <header className="no-print border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <a className="flex items-center gap-2.5 no-underline" href="#" aria-label="Daybook home">
            <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-blue-600 text-white shadow-[0_4px_10px_rgba(37,99,235,.22)]"><ListChecks size={19} /></span>
            <span className="font-heading text-[17px] font-extrabold tracking-[-.04em] text-slate-800">daybook<span className="text-blue-600">.</span></span>
          </a>
          <div className="hidden items-center gap-2 rounded-full bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-500 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Your report is private
          </div>
          <button onClick={clearForm} className="text-[12px] font-semibold text-slate-500 transition hover:text-blue-600">Start fresh</button>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pb-14 pt-7 sm:px-8 sm:pt-9 lg:px-10">
        <div className="no-print mb-7 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.14em] text-blue-600"><Sparkles size={14} /> Daily wrap-up</div>
            <h1 className="font-heading text-[28px] font-extrabold tracking-[-.045em] text-slate-800 sm:text-[34px]">End-of-day report</h1>
            <p className="mt-1.5 max-w-lg text-[13px] leading-5 text-slate-500">Capture what you accomplished today. Your polished manager-ready update writes itself.</p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[11px] font-medium text-slate-500 md:self-auto">
            <CalendarDays size={15} className="text-blue-500" /> {readableDate(employee.date)}
          </div>
        </div>

        <div className="no-print mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard icon={Clock3} label="Total hours" value={counts.hours.toFixed(1)} unit="hrs" tone="blue" />
          <StatCard icon={CheckCircle2} label="Completed" value={counts.completed} tone="green" />
          <StatCard icon={ArrowUpRight} label="In progress" value={counts.progress} tone="amber" />
          <StatCard icon={AlertCircle} label="Blocked" value={counts.blocked} tone="rose" />
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(420px,.92fr)] xl:gap-6">
          <div className="no-print space-y-4">
            <div className="panel-card">
              <SectionHeading icon={UserRound} number="1" title="Your details" detail="A little context for your manager" />
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <TextField name="employee-name" label="Full name" placeholder="e.g. Alex Morgan" autoComplete="name" value={employee.name} aria-invalid={Boolean(errors.name)} onChange={(event) => { setEmployee({ ...employee, name: event.target.value }); if (event.target.value.trim()) setErrors({ ...errors, name: "" }); }} />
                  {errors.name && <p className="mt-1 text-[11px] text-rose-600">{errors.name}</p>}
                </div>
                <TextField label="Report date" type="date" value={employee.date} onChange={(event) => setEmployee({ ...employee, date: event.target.value })} />
                <TextField className="sm:col-span-2" label="Team or department" optional placeholder="e.g. Product Design" value={employee.team} onChange={(event) => setEmployee({ ...employee, team: event.target.value })} />
              </div>
            </div>

            <div className="panel-card">
              <div className="mb-4 flex items-start justify-between gap-3">
                <SectionHeading icon={BriefcaseBusiness} number="2" title="Today's work" detail="Add a task for each thing you worked on" />
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">{validTasks.length} {validTasks.length === 1 ? "task" : "tasks"}</span>
              </div>
              <div className="space-y-3">
                {tasks.map((task, index) => (
                  <div key={task.id} className="task-card">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-[.1em] text-slate-400">Task {String(index + 1).padStart(2, "0")}</span>
                      <button type="button" onClick={() => removeTask(task.id)} aria-label={`Remove task ${index + 1}`} className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <FieldLabel>Task title</FieldLabel>
                        <input className={`field-control ${errors[task.id] ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100" : ""}`} placeholder="What did you work on?" value={task.title} onChange={(event) => updateTask(task.id, "title", event.target.value)} />
                        {errors[task.id] && <p className="mt-1 text-[11px] text-rose-600">{errors[task.id]}</p>}
                      </div>
                      <TextAreaField label="Description" rows={2} placeholder="Add a little detail about the work..." value={task.description} onChange={(event) => updateTask(task.id, "description", event.target.value)} />
                      <div className="grid gap-3 sm:grid-cols-[1fr_125px]">
                        <div>
                          <FieldLabel>Status</FieldLabel>
                          <div className="relative">
                            <select className={`field-control appearance-none pr-9 ${task.status === "Completed" ? "text-emerald-700" : task.status === "Blocked" ? "text-rose-700" : "text-blue-700"}`} value={task.status} onChange={(event) => updateTask(task.id, "status", event.target.value)}>
                              <option>Completed</option><option>In Progress</option><option>Blocked</option>
                            </select>
                            <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          </div>
                        </div>
                        <div>
                          <FieldLabel>Hours spent</FieldLabel>
                          <div className="relative">
                            <input type="number" min="0" max="24" step="0.25" className="field-control pr-10" placeholder="0.0" value={task.hours} onChange={(event) => {
                              const value = event.target.value;
                              updateTask(task.id, "hours", value === "" ? "" : String(Math.min(24, Math.max(0, Number(value)))));
                            }} />
                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">hrs</span>
                          </div>
                        </div>
                      </div>
                      <TextField label="Comments or updates" optional placeholder="Progress, handoff notes, or context..." value={task.comments} onChange={(event) => updateTask(task.id, "comments", event.target.value)} />
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={addTask} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-blue-200 bg-blue-50/40 py-2.5 text-[12px] font-semibold text-blue-600 transition hover:border-blue-400 hover:bg-blue-50"><Plus size={15} /> Add another task</button>
            </div>

            <div className="panel-card">
              <SectionHeading icon={Lightbulb} number="3" title="Daily notes" detail="Share the context behind your day" />
              <div className="space-y-4">
                <TextAreaField label="Key achievements & highlights" rows={2} placeholder="What are you most proud of today?" value={notes.achievements} onChange={(event) => setNotes({ ...notes, achievements: event.target.value })} />
                <TextAreaField label="Challenges encountered" optional rows={2} placeholder="Anything that slowed you down?" value={notes.challenges} onChange={(event) => setNotes({ ...notes, challenges: event.target.value })} />
                <TextAreaField label="Blockers needing manager help" optional rows={2} placeholder="What do you need help unblocking?" value={notes.managerBlockers || ""} onChange={(event) => setNotes({ ...notes, managerBlockers: event.target.value })} />
                <TextAreaField label="Tomorrow's priorities" rows={2} placeholder="What will you focus on next?" value={notes.priorities} onChange={(event) => setNotes({ ...notes, priorities: event.target.value })} />
              </div>
            </div>
          </div>

          <aside className="lg:sticky lg:top-5">
            <div className="no-print mb-3 flex items-center justify-between">
              <div>
                <h2 className="font-heading text-[14px] font-bold text-slate-800">Live report preview</h2>
                <p className="mt-0.5 text-[11px] text-slate-400">Updates as you type</p>
              </div>
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live</span>
            </div>
            <article className="report-paper">
              <div className="report-topline" />
              <div className="px-6 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-7">
                <div className="mb-6 flex items-start justify-between gap-3">
                  <div>
                    <div className="mb-2 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[.16em] text-blue-600"><span className="flex h-4 w-4 items-center justify-center rounded bg-blue-600 text-white"><ListChecks size={10} /></span> Daybook · Daily update</div>
                    <h2 className="font-heading text-[21px] font-extrabold leading-tight tracking-[-.045em] text-slate-800 sm:text-[23px]">End-of-Day<br className="sm:hidden" /> Work Report</h2>
                    <p className="mt-1 text-[11px] text-slate-400">A summary of today's progress and priorities.</p>
                  </div>
                  <div className="hidden rounded-xl bg-slate-50 px-3 py-2 text-right sm:block">
                    <div className="text-[9px] font-semibold uppercase tracking-[.1em] text-slate-400">Report date</div>
                    <div className="mt-1 text-[11px] font-bold text-slate-700">{employee.date ? new Date(`${employee.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}</div>
                  </div>
                </div>
                <div className="mb-5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-slate-50/90 p-3.5">
                  <div><div className="mb-1 text-[9px] font-bold uppercase tracking-[.1em] text-slate-400">Prepared by</div><div className="text-[12px] font-semibold text-slate-700">{employee.name.trim() || <span className="font-normal italic text-slate-300">Your name</span>}</div></div>
                  <div><div className="mb-1 text-[9px] font-bold uppercase tracking-[.1em] text-slate-400">Date</div><div className="text-[12px] font-semibold text-slate-700">{employee.date ? new Date(`${employee.date}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—"}</div></div>
                  {employee.team && <div className="col-span-2"><div className="mb-1 text-[9px] font-bold uppercase tracking-[.1em] text-slate-400">Team / Department</div><div className="text-[12px] font-semibold text-slate-700">{employee.team}</div></div>}
                </div>

                <ReportSection icon={CheckCircle2} title="Tasks completed">
                  {displayTasks.filter((task) => task.status === "Completed").length ? (
                    <ul className="space-y-2.5">
                      {displayTasks.filter((task) => task.status === "Completed").map((task) => <li key={task.id} className="report-task"><span className="report-bullet bg-emerald-500" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5"><span className="text-[12px] font-semibold text-slate-700">{task.title}</span>{task.hours && <span className="whitespace-nowrap text-[10px] font-medium text-slate-400">{task.hours}h</span>}</div>{task.description && <p className="mt-0.5 text-[10px] leading-[1.55] text-slate-500">{task.description}</p>}{task.comments && <p className="mt-1 text-[10px] italic leading-[1.5] text-slate-400">{task.comments}</p>}</div></li>)}
                    </ul>
                  ) : <p className="preview-empty">Completed tasks will appear here.</p>}
                </ReportSection>
                <ReportSection icon={ArrowUpRight} title="Tasks in progress">
                  {displayTasks.filter((task) => task.status === "In Progress").length ? <ul className="space-y-2.5">{displayTasks.filter((task) => task.status === "In Progress").map((task) => <li key={task.id} className="report-task"><span className="report-bullet bg-blue-500" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5"><span className="text-[12px] font-semibold text-slate-700">{task.title}</span>{task.hours && <span className="whitespace-nowrap text-[10px] font-medium text-slate-400">{task.hours}h</span>}</div>{task.description && <p className="mt-0.5 text-[10px] leading-[1.55] text-slate-500">{task.description}</p>}{task.comments && <p className="mt-1 text-[10px] italic leading-[1.5] text-slate-400">{task.comments}</p>}</div></li>)}</ul> : <p className="preview-empty">In-progress tasks will appear here.</p>}
                </ReportSection>
                <ReportSection icon={Flag} title="Blockers & dependencies">
                  {displayTasks.filter((task) => task.status === "Blocked").length || notes.managerBlockers?.trim() ? <ul className="space-y-2.5">{displayTasks.filter((task) => task.status === "Blocked").map((task) => <li key={task.id} className="report-task"><span className="report-bullet bg-rose-500" /><div><div className="text-[12px] font-semibold text-slate-700">{task.title}</div>{(task.description || task.comments) && <p className="mt-0.5 text-[10px] leading-[1.55] text-slate-500">{task.description || task.comments}</p>}</div></li>)}{notes.managerBlockers?.trim() && <li className="report-task"><span className="report-bullet bg-rose-500" /><p className="text-[11px] leading-[1.6] text-slate-600">{notes.managerBlockers}</p></li>}</ul> : <p className="preview-empty">No blockers reported.</p>}
                </ReportSection>
                <ReportSection icon={Sparkles} title="Daily achievements">
                  {notes.achievements.trim() ? <p className="whitespace-pre-line text-[11px] leading-[1.7] text-slate-600">{notes.achievements}</p> : <p className="preview-empty">Your highlights will appear here.</p>}
                </ReportSection>
                {notes.challenges.trim() && <ReportSection icon={CircleHelp} title="Challenges encountered"><p className="whitespace-pre-line text-[11px] leading-[1.7] text-slate-600">{notes.challenges}</p></ReportSection>}
                <div className="mb-5 flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3">
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-600"><Clock3 size={14} className="text-blue-600" /> Total hours spent</div>
                  <div className="font-heading text-[17px] font-extrabold text-blue-700">{counts.hours.toFixed(1)} <span className="text-[10px] font-semibold">hrs</span></div>
                </div>
                <ReportSection icon={ArrowUpRight} title="Tomorrow's priorities" className="mb-0">
                  {notes.priorities.trim() ? <p className="whitespace-pre-line text-[11px] leading-[1.7] text-slate-600">{notes.priorities}</p> : <p className="preview-empty">Your next-day priorities will appear here.</p>}
                </ReportSection>
                <div className="mt-6 border-t border-slate-100 pt-3 text-center text-[9px] text-slate-300">Prepared with Daybook · End-of-day work report</div>
              </div>
            </article>
            <div className="no-print mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button onClick={copyReport} className="action-button"><Clipboard size={14} />Copy</button>
              <button onClick={downloadText} className="action-button"><ArrowDownToLine size={14} />TXT</button>
              <button onClick={downloadPdf} className="action-button"><FileText size={14} />PDF</button>
              <button onClick={validateAndPrint} className="action-button"><Printer size={14} />Print</button>
            </div>
            <p className="no-print mt-2.5 text-center text-[10px] text-slate-400">Fill in your details and add a task title before printing.</p>
          </aside>
        </div>
      </main>
      {toast && <div role="status" className="no-print fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-[12px] font-medium text-white shadow-xl"><Check size={15} className="text-emerald-400" />{toast}<button onClick={() => setToast("")} aria-label="Dismiss notification" className="ml-1 text-slate-400 hover:text-white"><X size={14} /></button></div>}
      <div className="print-only hidden"><span>{reportText({ ...employee, ...notes }, validTasks)}</span></div>
    </div>
  );
}

export default App;
