/* Cloudinary upload bridge.
 *
 * Preserves the existing integration exactly, from
 * `app/builder/page.tsx:46-66` and `app/dashboard/page.tsx:226-262`:
 *   * the same unsigned `upload_preset` and `cloud_name`;
 *   * the same endpoint, api.cloudinary.com/v1_1/<cloud>/image/upload;
 *   * the same client-side guards — `image/*` only and a 10 MB cap;
 *   * the same `secure_url` taken from the response.
 *
 * No new upload requirements, no folder or preset changes. This exists only
 * because selecting a File and posting FormData is a browser API that WASM
 * cannot reach directly.
 */

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

window.megaUpload = {
  /** Does the browser currently hold a chosen file for this input id? */
  hasFile(inputId) {
    const el = document.getElementById(inputId);
    return !!(el && el.files && el.files.length > 0);
  },

  /** A local preview URL for the chosen file, or "" when none. */
  previewUrl(inputId) {
    const el = document.getElementById(inputId);
    if (!el || !el.files || !el.files[0]) return "";
    return URL.createObjectURL(el.files[0]);
  },

  /**
   * Upload the chosen file and return its secure_url.
   * Returns { ok, url } or { ok: false, error }.
   */
  async upload(inputId, cloudName, preset) {
    const el = document.getElementById(inputId);
    const file = el && el.files && el.files[0];
    if (!file) return { ok: true, url: "" };

    // Same two guards as the original, same messages.
    if (!file.type.startsWith("image/")) {
      return { ok: false, error: "Only image files can be uploaded." };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, error: "Images must be 10 MB or smaller." };
    }

    const data = new FormData();
    data.append("file", file);
    data.append("upload_preset", preset);

    try {
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: "POST", body: data }
      );
      if (!res.ok) {
        return {
          ok: false,
          error:
            "Failed to upload image to Cloudinary. Make sure your upload preset is set to unsigned.",
        };
      }
      const json = await res.json();
      return { ok: true, url: json.secure_url || "" };
    } catch (e) {
      return { ok: false, error: (e && e.message) || "Image upload failed." };
    }
  },
};
