import assert from "node:assert/strict";
import { cldUrl } from "../src/utils/cloudinaryUrl.js";

assert.equal(
  cldUrl("https://res.cloudinary.com/demo/image/upload/v123/sample.jpg", { width: 600 }),
  "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_600,c_limit/v123/sample.jpg"
);

assert.equal(
  cldUrl("https://res.cloudinary.com/demo/image/upload/sample.png", { width: 400 }),
  "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_400,c_limit/sample.png"
);

assert.equal(
  cldUrl("https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_400,c_limit/sample.png", { width: 800 }),
  "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_400,c_limit/sample.png"
);

assert.equal(
  cldUrl("https://example.com/images/photo.jpg", { width: 600 }),
  "https://example.com/images/photo.jpg"
);

assert.equal(cldUrl("/ngo-logo.jpeg", { width: 200 }), "/ngo-logo.jpeg");
assert.equal(cldUrl(null, { width: 400 }), null);

console.log("cloudinaryUrl assertions passed.");
