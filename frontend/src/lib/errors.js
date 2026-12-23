export function getErrorMessage(error) {
  if (!error.response) {
    return "Cannot reach the server. Check that the backend is running.";
  }
  const detail = error.response.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => `${(item.loc ?? []).slice(1).join(".")}: ${item.msg}`)
      .join("; ");
  }
  return "Something went wrong. Please try again.";
}