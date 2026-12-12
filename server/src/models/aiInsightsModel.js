async function getTransactionsForPeriod(supabase, userId, from, to) {
  const start = `${from}T00:00:00.000Z`;
  const end = `${to}T23:59:59.999Z`;

  const { data, error } = await supabase
    .from("expenses")
    .select("amount,type,category,date")
    .eq("user_id", userId)
    .gte("date", start)
    .lte("date", end)
    .order("date", { ascending: true });

  if (error) {
    const dbError = new Error(error.message || "Could not load transactions for AI insights.");
    dbError.statusCode = 500;
    dbError.code = error.code || "DATABASE_ERROR";
    throw dbError;
  }

  return data ?? [];
}

export { getTransactionsForPeriod };
