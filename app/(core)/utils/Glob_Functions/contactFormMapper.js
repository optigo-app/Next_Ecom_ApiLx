const EXTRA_SEPARATOR = "\n"; 

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

 
export const detectApiKey = (field) => {
  const text = norm(`${field.label} ${field.placeholder} ${field.id}`);
  const has = (...words) => words.some((w) => text.includes(w));

  if (field.type === "email" || has("email", "mail")) return "EmailId";
  if (field.type === "tel" || has("phone", "mobile", "whatsapp", "contactno", "contactnumber"))
    return "mobileno";
  if (has("company", "organization", "organisation", "business", "firm"))
    return "InQuiryCompanyName";
  if (has("subject", "topic")) return "InQuirySubject";
//   if (has("website", "url", "weblink")) return "WebSite";
  if (field.type === "textarea" || has("message", "comment", "query", "enquiry", "inquiry", "details"))
    return "Be_In_Message";
  if (has("name")) return "FullName";
  return null; 
};

/* values = { [field.id]: "typed value" } */
export const buildContactPayload = (fields = [], values = {}) => {
  const payload = {
    FullName: "",
    InQuiryCompanyName: "",
    EmailId: "",
    mobileno: "",
    InQuirySubject: "",
    WebSite: "beluxjewel.web",
    Be_In_Message: "",
  };
  let mainMessage = "";
  const extras = [];

  fields.forEach((f) => {
    const val = String(values[f.id] ?? "").trim();
    if (!val) return;

    const key = detectApiKey(f);

    if (key === "Be_In_Message") {
      if (!mainMessage) mainMessage = val;  
      else extras.push(`${f.label || f.id}: ${val}`);
    } else if (key && !payload[key]) {
      payload[key] = val;  
    } else {
       
      extras.push(`${f.label || f.id}: ${val}`);
    }
  });

  payload.Be_In_Message = [mainMessage, ...extras].filter(Boolean).join(EXTRA_SEPARATOR);
  return payload;
};

/* Validation */
export const validateContactFields = (fields = [], values = {}) => {
  const errors = {};
  fields.forEach((f) => {
    const val = String(values[f.id] ?? "").trim();
    const label = f.label || f.placeholder || "this field";
    const key = detectApiKey(f);

    if ((f.required || key === "FullName" || key === "EmailId") && !val) {
      errors[f.id] = `Please enter ${label.toLowerCase()}`;
      return;
    }
    if (!val) return;
    if (key === "EmailId" && !/\S+@\S+\.\S+/.test(val))
      errors[f.id] = "Please enter a valid email address";
    if (key === "mobileno" && !/^\d{10}$/.test(val))
      errors[f.id] = "Phone must be a 10-digit number";
  });
  return errors;
};