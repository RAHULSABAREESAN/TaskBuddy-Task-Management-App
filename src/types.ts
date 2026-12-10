export type Priority = 'Low' | 'Medium' | 'High'
export type Task = {
  id: string
  user_id?: string
  title: string
  priority: Priority
  category: string
  completed: boolean
  created_at: string
}
