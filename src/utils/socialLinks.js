export function normalizeLinkedIn(raw = "") {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { empty: true, valid: true, url: "", handle: "", error: "" };
  }

  const cleaned = trimmed.replace(/^@+/, "");

  // Handle full URL or domain-prefixed input
  if (/^(https?:\/\/)?(www\.)?linkedin\.com\//i.test(cleaned)) {
    const withProtocol = /^https?:\/\//i.test(cleaned)
      ? cleaned
      : `https://${cleaned}`;

    try {
      const parsed = new URL(withProtocol);
      const path = parsed.pathname.replace(/\/+$/, "");
      if (!path || path === "/") {
        return {
          empty: false,
          valid: false,
          url: "",
          handle: "",
          error: "Include your LinkedIn profile path (e.g. linkedin.com/in/your-name).",
        };
      }
      const slug = path.split("/").filter(Boolean).pop() || "";
      return {
        empty: false,
        valid: true,
        url: `https://www.linkedin.com${path}`,
        handle: slug,
        error: "",
      };
    } catch {
      return {
        empty: false,
        valid: false,
        url: "",
        handle: "",
        error: "Enter a valid LinkedIn URL or handle.",
      };
    }
  }

  // Reject unrelated URLs
  if (cleaned.includes("://") || cleaned.includes(".")) {
    return {
      empty: false,
      valid: false,
      url: "",
      handle: "",
      error: "Please enter a LinkedIn URL (linkedin.com/in/...) or just your handle.",
    };
  }

  if (!/^[a-zA-Z0-9-_%]{2,100}$/.test(cleaned)) {
    return {
      empty: false,
      valid: false,
      url: "",
      handle: "",
      error: "LinkedIn handle can contain letters, numbers, and hyphens.",
    };
  }

  return {
    empty: false,
    valid: true,
    url: `https://www.linkedin.com/in/${cleaned}`,
    handle: cleaned,
    error: "",
  };
}

export function normalizeGitHub(raw = "") {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { empty: true, valid: true, url: "", handle: "", error: "" };
  }

  const cleaned = trimmed.replace(/^@+/, "");

  if (/^(https?:\/\/)?(www\.)?github\.com\//i.test(cleaned)) {
    const withProtocol = /^https?:\/\//i.test(cleaned)
      ? cleaned
      : `https://${cleaned}`;

    try {
      const parsed = new URL(withProtocol);
      const segments = parsed.pathname.split("/").filter(Boolean);
      const username = segments[0] || "";
      if (!isValidGitHubUsername(username)) {
        return {
          empty: false,
          valid: false,
          url: "",
          handle: "",
          error: "Enter a valid GitHub profile URL (e.g. github.com/username).",
        };
      }
      return {
        empty: false,
        valid: true,
        url: `https://github.com/${username}`,
        handle: username,
        error: "",
      };
    } catch {
      return {
        empty: false,
        valid: false,
        url: "",
        handle: "",
        error: "Enter a valid GitHub URL or username.",
      };
    }
  }

  if (cleaned.includes("://") || cleaned.includes(".") || cleaned.includes("/")) {
    return {
      empty: false,
      valid: false,
      url: "",
      handle: "",
      error: "Please enter a GitHub URL (github.com/username) or your username.",
    };
  }

  if (!isValidGitHubUsername(cleaned)) {
    return {
      empty: false,
      valid: false,
      url: "",
      handle: "",
      error: "GitHub usernames use letters, numbers, or single hyphens (max 39 chars).",
    };
  }

  return {
    empty: false,
    valid: true,
    url: `https://github.com/${cleaned}`,
    handle: cleaned,
    error: "",
  };
}

function isValidGitHubUsername(name) {
  return /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(name);
}

export function normalizeInstagram(raw = "") {
  const value = raw.trim();
  if (!value) return {empty:true, valid:true, url:"", handle:"", error:""};
  const match = value.match(/^(?:(?:https?:\/\/)?(?:www\.)?instagram\.com\/|@)?([a-z0-9_][a-z0-9_.]{0,29})\/?(?:[?#].*)?$/i);
  if (!match || match[1].endsWith(".") || match[1].includes("..")) {
    return {empty:false, valid:false, url:"", handle:"", error:"Enter your Instagram username or profile URL."};
  }
  const handle = match[1];
  return {empty:false, valid:true, url:"https://www.instagram.com/"+handle+"/", handle, error:""};
}
