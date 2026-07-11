/**
 * Register an India TRAI DLT template (required before any SMS send) and check a
 * number against the national DND registry.
 */
import { QeetNotify } from "@qeet-notify/node";

const client = new QeetNotify({ apiKey: process.env.QEETNOTIFY_API_KEY!, baseUrl: process.env.QEETNOTIFY_BASE_URL });

const { id } = await client.dlt.register({
  carrier: "jio",
  template_id_ext: "1707160000000000000",
  template_name: "otp_login",
  category: "transactional",
  body_regex: String.raw`Your OTP is \d{6}`,
});
console.log("registered DLT template", id, "(status: pending approval)");

const onDND = await client.ndnc.check("+919812345678", "promotional");
console.log("number on DND list:", onDND);
