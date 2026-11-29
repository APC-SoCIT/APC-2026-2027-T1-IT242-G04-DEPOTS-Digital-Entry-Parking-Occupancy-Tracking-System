export async function writeAudit(
  supabase: any,
  entry: {
    action: string;
    actor_id?: string | null;
    target_type?: string;
    target_id?: string;
    details?: Record<string, any>;
  },
) {
  const { error } = await supabase.from('audit_logs').insert({
    action: entry.action,
    actor_id: entry.actor_id ?? null,
    target_type: entry.target_type ?? null,
    target_id: entry.target_id ?? null,
    details: entry.details ?? null,
  });

  // Audit failures should never break the main action
  if (error) console.error('Audit log failed:', error.message);
}