import { OG_SIZE, renderProDesignsOg } from "./og";

export const alt = "MEGA Devs Pro Designs — live, editable interactive cards";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderProDesignsOg("Pro Designs", "Live, editable interactive cards. Copy the code or share a link.");
}
