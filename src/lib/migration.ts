import { supabase, isSupabaseConfigured } from './supabase';
import { Note, StudyTask } from '../types';

export async function migrateGuestDataToCloud(userId: string) {
  if (!isSupabaseConfigured || !supabase) return;

  try {
    // 1. Migrate local notes
    const localNotesStr = localStorage.getItem('nexora_notes');
    if (localNotesStr) {
      const localNotes: Note[] = JSON.parse(localNotesStr);
      for (const note of localNotes) {
        // Check if note with same title exists in cloud
        const { data: existing } = await supabase
          .from('study_notes')
          .select('id')
          .eq('user_id', userId)
          .eq('title', note.title)
          .single();

        if (!existing) {
          await supabase.from('study_notes').insert({
            user_id: userId,
            title: note.title,
            content: note.content,
            subject: note.subject,
            tags: note.tags,
            updated_at: new Date().toISOString()
          });
        }
      }
    }

    // 2. Migrate local tasks
    const localTasksStr = localStorage.getItem('nexora_tasks');
    if (localTasksStr) {
      const localTasks: StudyTask[] = JSON.parse(localTasksStr);
      for (const task of localTasks) {
        const { data: existing } = await supabase
          .from('study_tasks')
          .select('id')
          .eq('user_id', userId)
          .eq('title', task.title)
          .single();

        if (!existing) {
          await supabase.from('study_tasks').insert({
            user_id: userId,
            title: task.title,
            subject: task.subject,
            due_date: task.dueDate,
            completed: task.completed,
            priority: task.priority
          });
        }
      }
    }
  } catch (err) {
    console.error('Data migration error:', err);
  }
}
