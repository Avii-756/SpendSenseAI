async function getTransactionsForAnalytics(supabase, userId, from, to) {
  let query = supabase
    .from("expenses")
    .select("amount,type,category,date")
    .eq("user_id", userId);

  if (from) query = query.gte("date", `${from}T00:00:00.000Z`);
  if (to) query = query.lte("date", `${to}T23:59:59.999Z`);

  const { data, error } = await query.order("date", { ascending: true });

  if (error) {
    const dbError = new Error(error.message || "Could not load analytics data.");
    dbError.statusCode = 500;
    dbError.code = error.code || "DATABASE_ERROR";
    throw dbError;
  }

  return data ?? [];
}

export { getTransactionsForAnalytics };
