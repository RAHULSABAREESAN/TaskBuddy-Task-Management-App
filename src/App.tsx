import { useEffect, useMemo, useState } from 'react'
import { Check, Circle, ClipboardList, LogOut, Plus, Trash2, Pencil, X, ListTodo, Sparkles } from 'lucide-react'
import { supabase } from './lib/supabase'
import type { Priority, Task } from './types'

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<Priority>('Medium')
  const [category, setCategory] = useState('General')
  const [filter, setFilter] = useState<'All' | 'Active' | 'Completed'>('All')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase!.auth.getSession().then(({ data }) => {
      const session = data.session
      if (session) { setUserEmail(session.user.email ?? ''); loadTasks() }
    })
    const { data: listener } = supabase!.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? '')
      if (session) setTimeout(loadTasks, 0)
      else setTasks([])
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function loadTasks() {
    if (!supabase) return
    const { data, error } = await supabase.from('tasks').select('*').order('created_at', { ascending: false })
    if (error) setMessage(error.message)
    else setTasks((data ?? []) as Task[])
  }

  useEffect(() => {
    if (!supabase || !userEmail) return
    const channel = supabase.channel('taskbuddy-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => loadTasks())
      .subscribe()
    return () => { supabase!.removeChannel(channel) }
  }, [userEmail])

  async function authenticate(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setLoading(true); setMessage('')
    try {
      const result = authMode === 'signup'
        ? await supabase.auth.signUp({ email: authEmail, password: authPassword })
        : await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword })
      const errorMessage = result.error?.message
      setMessage(errorMessage?.toLowerCase().includes('failed to fetch')
        ? 'Could not reach Supabase. Verify your Project URL and internet connection.'
        : errorMessage ?? (authMode === 'signup' ? 'Account created. Check your email if confirmation is enabled.' : 'Signed in.'))
      if (!result.error && result.data.session) { setUserEmail(authEmail); loadTasks() }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unable to contact Supabase.'
      setMessage(errorMessage.toLowerCase().includes('failed to fetch')
        ? 'Could not reach Supabase. Verify your Project URL and internet connection.'
        : errorMessage)
    } finally {
      setLoading(false)
    }
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut()
    setUserEmail(''); setTasks([])
  }

  async function addTask(e: React.FormEvent) {
    e.preventDefault()
    const clean = title.trim()
    if (!clean) return
    if (supabase) {
      const { data, error } = await supabase.from('tasks').insert({ title: clean, priority, category }).select().single()
      if (error) setMessage(error.message); else if (data) setTasks(prev => [data as Task, ...prev])
    }
    setTitle('')
  }

  async function toggleTask(task: Task) {
    const updated = { ...task, completed: !task.completed }
    if (supabase) {
      const { error } = await supabase.from('tasks').update({ completed: updated.completed }).eq('id', task.id)
      if (error) { setMessage(error.message); return }
    }
    setTasks(prev => prev.map(t => t.id === task.id ? updated : t))
  }

  async function deleteTask(id: string) {
    if (supabase) {
      const { error } = await supabase.from('tasks').delete().eq('id', id)
      if (error) { setMessage(error.message); return }
    }
    setTasks(prev => prev.filter(t => t.id !== id))
  }

  async function saveEdit(task: Task) {
    const clean = editTitle.trim()
    if (!clean) return
    if (supabase) {
      const { error } = await supabase.from('tasks').update({ title: clean }).eq('id', task.id)
      if (error) { setMessage(error.message); return }
    }
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, title: clean } : t))
    setEditing(null)
  }

  async function clearCompleted() {
    const ids = tasks.filter(t => t.completed).map(t => t.id)
    if (supabase && ids.length) {
      const { error } = await supabase.from('tasks').delete().in('id', ids)
      if (error) { setMessage(error.message); return }
    }
    setTasks(prev => prev.filter(t => !t.completed))
  }

  const completed = tasks.filter(t => t.completed).length
  const visible = useMemo(() => tasks.filter(t => {
    const matchesFilter = filter === 'All' || (filter === 'Active' && !t.completed) || (filter === 'Completed' && t.completed)
    return matchesFilter && t.title.toLowerCase().includes(search.toLowerCase())
  }), [tasks, filter, search])
  const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0

  if (!supabase) return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="brand-mark"><ListTodo size={25}/></div>
        <h1>Task<span>Buddy</span></h1>
        <p>Your friendly task manager</p>
        <h2>Connect Supabase to get started</h2>
        <p>Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file, then restart the app.</p>
        <p>Use the Project URL from Supabase Settings &gt; API (for example, https://your-project.supabase.co), not the dashboard URL.</p>
      </section>
    </main>
  )

  if (!userEmail) return (
    <main className="auth-shell">
      <form className="auth-card" onSubmit={authenticate}>
        <div className="brand-mark"><ListTodo size={25}/></div>
        <h1>Task<span>Buddy</span></h1>
        <p>Your friendly task manager</p>
        <h2>{authMode === 'signin' ? 'Welcome back' : 'Create your account'}</h2>
        <label>Email<input type="email" required value={authEmail} onChange={e => setAuthEmail(e.target.value)} placeholder="you@example.com"/></label>
        <label>Password<input type="password" required minLength={6} value={authPassword} onChange={e => setAuthPassword(e.target.value)} placeholder="At least 6 characters"/></label>
        <button className="primary full" disabled={loading}>{loading ? 'Please wait…' : authMode === 'signin' ? 'Sign in' : 'Create account'}</button>
        <button type="button" className="text-button" onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}>{authMode === 'signin' ? 'New here? Create an account' : 'Already have an account? Sign in'}</button>
        {message && <p className="notice">{message}</p>}
      </form>
    </main>
  )

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark"><ListTodo size={26}/></div>
        <div><h1>Task<span>Buddy</span></h1><p>Your friendly task manager</p></div>
        <div className="account"><span>{userEmail}</span><button className="icon-button" title="Sign out" onClick={signOut}><LogOut size={17}/></button></div>
      </header>

      <section className="welcome-row">
        <div><div className="eyebrow"><Sparkles size={14}/> YOUR WORKSPACE</div><h2>Stay on top of your day.</h2><p>Small steps make big progress. Add a task and get moving.</p></div>
        <div className="stat-card"><strong>{tasks.length}</strong><span>Total tasks</span><strong>{completed}</strong><span>Completed</span></div>
      </section>

      {message && <div className="notice">{message}<button onClick={() => setMessage('')}><X size={14}/></button></div>}

      <form className="add-form" onSubmit={addTask}>
        <input className="task-input" value={title} onChange={e => setTitle(e.target.value)} placeholder="What needs to get done?" aria-label="Task title"/>
        <select value={priority} onChange={e => setPriority(e.target.value as Priority)} aria-label="Priority"><option>Low</option><option>Medium</option><option>High</option></select>
        <select value={category} onChange={e => setCategory(e.target.value)} aria-label="Category"><option>General</option><option>Work</option><option>Study</option><option>Personal</option><option>Health</option></select>
        <button className="primary add-button" disabled={!title.trim()}><Plus size={18}/> Add Task</button>
      </form>

      <section className="task-panel">
        <div className="panel-heading"><div><h3>My tasks</h3><p>{tasks.length} tasks in your list</p></div><input className="search" placeholder="Search tasks…" value={search} onChange={e => setSearch(e.target.value)}/></div>
        <div className="filters">{(['All', 'Active', 'Completed'] as const).map(f => <button key={f} className={filter === f ? 'filter active' : 'filter'} onClick={() => setFilter(f)}>{f}<span>{f === 'All' ? tasks.length : f === 'Active' ? tasks.length - completed : completed}</span></button>)}</div>
        <div className="task-list">
          {visible.length === 0 ? <div className="empty"><ClipboardList size={34}/><strong>{tasks.length ? 'No matching tasks' : 'Your task list is empty'}</strong><span>Add a task above to get started.</span></div> : visible.map(task => (
            <article className={task.completed ? 'task completed' : 'task'} key={task.id}>
              <button className="check-button" onClick={() => toggleTask(task)} aria-label={task.completed ? 'Mark task not completed' : 'Mark task completed'} aria-pressed={task.completed}>{task.completed ? <Check size={18}/> : <Circle size={19}/>}</button>
              <div className="task-content">
                {editing === task.id ? <form className="edit-form" onSubmit={e => { e.preventDefault(); saveEdit(task) }}><input autoFocus value={editTitle} onChange={e => setEditTitle(e.target.value)}/><button className="save-small">Save</button><button type="button" className="cancel-small" onClick={() => setEditing(null)}>Cancel</button></form> : <strong>{task.title}</strong>}
                <div className="task-meta"><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span><span>{task.category}</span><span>{new Date(task.created_at).toLocaleDateString()}</span><span className={task.completed ? 'task-status complete' : 'task-status'}>{task.completed ? 'Completed' : 'Not completed'}</span></div>
              </div>
              <div className="task-actions"><button className="icon-button" title="Edit task" onClick={() => { setEditing(task.id); setEditTitle(task.title) }}><Pencil size={16}/></button><button className="icon-button danger" title="Delete task" onClick={() => deleteTask(task.id)}><Trash2 size={16}/></button></div>
            </article>
          ))}
        </div>
        <div className="progress-area"><div className="progress-label"><span>{completed} of {tasks.length} tasks completed</span><strong>{percent}%</strong></div><div className="progress-track"><div className="progress-fill" style={{ width: `${percent}%` }}/></div></div>
        <div className="panel-footer"><span>{tasks.length - completed} tasks remaining</span><button className="clear-button" onClick={clearCompleted}>Clear completed</button></div>
      </section>
      <footer>Made for focused days <span>✦</span> TaskBuddy</footer>
    </main>
  )
}
