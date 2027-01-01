/* outline_links.js: which course outline addresses a page may link.
 *
 * A college's curriculum site lists the reports of each course and marks the ones any reader may open. An address that
 * opens a report (reportId=) is linked only where the site's own list marks that report public. Every other address, a
 * catalog page or a PDF, is linked as it stands. A page that gets "" back names the source without a link.
 *
 * The address an eLumen outline is read from opens for a program only. A person reads the same outline on the college's
 * public view, https://<college>.elumenapp.com/public/, so that is where such a link goes.
 *
 * A file a college sent us is filed under the address of our own work on it. That is no page of the college's, so it links nowhere.
 *
 * Written by kb/_build_outline_links.py from the lists in kb/course_outline_index. Do not edit it by hand.
 */
(function (root) {
  "use strict";
  var PUBLIC = {
    "butte.curriqunet.com": [213],
    "ccsf.curricunet.com": [28],
    "chabot.curriqunet.com": [347, 361],
    "chaffey.curriqunet.com": [225, 1225],
    "clovis.curriqunet.com": [362, 487],
    "craftonhills.curriqunet.com": [319, 337, 343, 427, 479, 480],
    "cuesta.curriqunet.com": [441, 462],
    "delta.curricunet.com": [248],
    "evc.curriqunet.com": [41, 260],
    "frc.curriqunet.com": [485],
    "fresno.curriqunet.com": [238],
    "hancockcollege.curriqunet.com": [296, 503],
    "imperial.curriqunet.com": [369],
    "lan.curriqunet.com": [314, 416],
    "laspositas.curriqunet.com": [347, 512],
    "madera.curriqunet.com": [504, 510, 511],
    "palomar.curriqunet.com": [99],
    "rccd.curriqunet.com": [97, 111],
    "reedley.curriqunet.com": [362, 385, 500],
    "riohondo.curriqunet.com": [338, 339, 358, 359],
    "sac.curriqunet.com": [192, 232, 267, 351],
    "saddleback.curriqunet.com": [190, 191, 198, 201, 203],
    "sbcc.curriqunet.com": [316],
    "sdccd.curriqunet.com": [4, 493],
    "shasta.curriqunet.com": [1],
    "sjcc.curriqunet.com": [352],
    "victorvalley.curriqunet.com": [270]
  };
  function page(url) {
    var u = String(url || ""), host = /^https?:\/\/([^\/?#]+)/i.exec(u), report = /[?&]reportId=(\d+)/i.exec(u);
    var view = /^https:\/\/api-prod\.elumenapp\.com\/curriculum\/api\/.*[?&]tenant=([a-z0-9-]+\.elumenapp\.com)/i.exec(u);
    if (view) return "https://" + view[1].toLowerCase() + "/public/";
    if (/^https?:\/\/(?:www\.)?github\.com\//i.test(u)) return "";
    if (!host || !report) return u;
    return (PUBLIC[host[1].toLowerCase()] || []).indexOf(Number(report[1])) > -1 ? u : "";
  }
  root.CPL_OUTLINE_LINKS = { page: page };
})(this);
