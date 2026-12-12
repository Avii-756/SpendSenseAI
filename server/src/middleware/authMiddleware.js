import { createUserSupabaseClient } from "../config/supabase.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "A valid access token is required." }
    });
  }

  const accessToken = header.slice(7).trim();
  if (!accessToken) {
    return res.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "A valid access token is required." }
    });
  }

  try {
    const userClient = createUserSupabaseClient(accessToken);
    const { data, error } = await userClient.auth.getUser(accessToken);

    if (error || !data?.user) {
      return res.status(401).json({
        success: false,
        error: { code: "INVALID_TOKEN", message: "The access token is invalid or has expired." }
      });
    }

    req.user = data.user;
    req.supabase = userClient;
    return next();
  } catch (error) {
    return next(error);
  }
}
