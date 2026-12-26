//the page shown at the server's address: HTML for a browser, JSON for anything else
export const about={
  name:'VidTube API',
  description:'Backend for a video sharing platform: accounts, videos, playlists, comments, likes, subscriptions and a channel dashboard',
  status:'running',
  healthCheck:'/api/v1/healthCheck',
  routes:['users','videos','comments','likes','playlists','subscriptions','tweets','dashboard'].map((name)=>`/api/v1/${name}`),
  source:'https://github.com/Ajayvarma915/VidTube'
}

const stack=['Node.js','Express 5','MongoDB','Mongoose aggregation','Cloudinary','JWT','bcrypt','Multer']

const steps=[
  'Register with a multipart form: full name, email, username, password and an avatar image.',
  'Log in to receive the session cookies.',
  'Call the other endpoints with those cookies, or send “Authorization: Bearer <token>”.'
]

//method, path, what it does, who may call it
export const groups=[
  {title:'Accounts and channels',endpoints:[
    ['POST','/api/v1/users/register','Create an account','Public'],
    ['POST','/api/v1/users/login','Log in','Public'],
    ['POST','/api/v1/users/refresh-token','Get a new access token','Public'],
    ['POST','/api/v1/users/logout','Log out','Signed in'],
    ['POST','/api/v1/users/change-password','Change your password','Signed in'],
    ['POST','/api/v1/users/current-user','Your profile','Signed in'],
    ['PATCH','/api/v1/users/update-account-details','Change name or email','Signed in'],
    ['PATCH','/api/v1/users/update-avatar','Replace your avatar','Signed in'],
    ['PATCH','/api/v1/users/update-coverImage','Replace your cover image','Signed in'],
    ['GET','/api/v1/users/c/:username','A channel with its subscriber counts','Signed in'],
    ['GET','/api/v1/users/watchHistory','Videos you have opened','Signed in']
  ]},
  {title:'Videos',endpoints:[
    ['GET','/api/v1/videos','Search, sort and page through videos','Signed in'],
    ['POST','/api/v1/videos','Upload a video and thumbnail','Signed in'],
    ['GET','/api/v1/videos/:videoId','Watch a video and count the view','Signed in'],
    ['PATCH','/api/v1/videos/:videoId','Edit title, description or thumbnail','Owner'],
    ['DELETE','/api/v1/videos/:videoId','Delete a video','Owner'],
    ['GET','/api/v1/videos/owner/:videoId','Who uploaded it','Signed in']
  ]},
  {title:'Comments',endpoints:[
    ['GET','/api/v1/comments/v/:videoId','Comments on a video','Signed in'],
    ['POST','/api/v1/comments/v/:videoId','Comment on a video','Signed in'],
    ['GET','/api/v1/comments/t/:tweetId','Comments on a tweet','Signed in'],
    ['POST','/api/v1/comments/t/:tweetId','Comment on a tweet','Signed in'],
    ['PATCH','/api/v1/comments/c/:commentId','Edit a comment','Owner'],
    ['DELETE','/api/v1/comments/c/:commentId','Delete a comment','Owner']
  ]},
  {title:'Likes',endpoints:[
    ['POST','/api/v1/likes/toggle/v/:videoId','Like or unlike a video','Signed in'],
    ['POST','/api/v1/likes/toggle/c/:commentId','Like or unlike a comment','Signed in'],
    ['POST','/api/v1/likes/toggle/t/:tweetId','Like or unlike a tweet','Signed in'],
    ['GET','/api/v1/likes/videos','Videos you liked','Signed in']
  ]},
  {title:'Playlists',endpoints:[
    ['POST','/api/v1/playlists','Create a playlist','Signed in'],
    ['GET','/api/v1/playlists/:playlistId','A playlist with its videos','Signed in'],
    ['PATCH','/api/v1/playlists/:playlistId','Rename a playlist','Owner'],
    ['DELETE','/api/v1/playlists/:playlistId','Delete a playlist','Owner'],
    ['PATCH','/api/v1/playlists/add/:videoId/:playlistId','Add a video','Owner'],
    ['PATCH','/api/v1/playlists/remove/:videoId/:playlistId','Remove a video','Owner'],
    ['GET','/api/v1/playlists/user/:userId','A user’s playlists','Signed in']
  ]},
  {title:'Subscriptions',endpoints:[
    ['POST','/api/v1/subscriptions/c/:channelId','Subscribe or unsubscribe','Signed in'],
    ['GET','/api/v1/subscriptions/c/:channelId','A channel’s subscribers','Signed in'],
    ['GET','/api/v1/subscriptions/u/:subscriberId','Channels a user follows','Signed in']
  ]},
  {title:'Tweets',endpoints:[
    ['POST','/api/v1/tweets','Post a tweet','Signed in'],
    ['PATCH','/api/v1/tweets/:tweetId','Edit a tweet','Owner'],
    ['DELETE','/api/v1/tweets/:tweetId','Delete a tweet','Owner'],
    ['GET','/api/v1/tweets/user/:userId','A user’s tweets','Signed in']
  ]},
  {title:'Dashboard and system',endpoints:[
    ['GET','/api/v1/dashboard/stats','Your views, likes, videos and subscribers','Signed in'],
    ['GET','/api/v1/dashboard/videos','Your uploads','Signed in'],
    ['GET','/api/v1/healthCheck','Server status','Public']
  ]},
]

const escape=(text)=>String(text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')

const row=([method,path,summary,access])=>`
      <li>
        <span class="method ${method.toLowerCase()}">${method}</span>
        <code>${escape(path).replace(/(:\w+)/g,'<em>$1</em>')}</code>
        <span class="summary">${escape(summary)}</span>
        <span class="access${access==='Public'?' public':''}">${escape(access)}</span>
      </li>`

const total=groups.reduce((sum,group)=>sum+group.endpoints.length,0)

export const landingPage=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(about.name)}</title>
<meta name="description" content="${escape(about.description)}">
<style>
  :root{--bg:#ffffff;--text:#16181d;--muted:#5b616e;--line:#e4e6eb;--soft:#f6f7f9;--accent:#1f5fd6;--accent-text:#ffffff;
        --get:#0b6b4f;--post:#1f5fd6;--put:#8a5300;--patch:#8a5300;--delete:#b3261e}
  @media (prefers-color-scheme:dark){:root{--bg:#0f1115;--text:#e8eaf0;--muted:#9aa1af;--line:#262a33;--soft:#161920;--accent:#7aa7ff;--accent-text:#0f1115;
        --get:#5fd0a8;--post:#7aa7ff;--put:#e6b35a;--patch:#e6b35a;--delete:#ff8a80}}
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:var(--bg);color:var(--text);font:15px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  main{max-width:880px;margin:0 auto;padding:56px 20px 72px}
  .status{display:inline-flex;align-items:center;gap:8px;color:var(--muted);font-size:13px}
  .status::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--get)}
  h1{font-size:34px;line-height:1.2;letter-spacing:-.02em;margin:12px 0 10px}
  .lead{color:var(--muted);font-size:17px;max-width:62ch}
  .actions{display:flex;flex-wrap:wrap;gap:10px;margin:24px 0}
  a.button{display:inline-block;padding:9px 16px;border-radius:8px;border:1px solid var(--line);color:var(--text);text-decoration:none;font-weight:600}
  a.button.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-text)}
  a.button:hover{filter:brightness(1.08)}
  a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .stack{display:flex;flex-wrap:wrap;gap:6px;list-style:none}
  .stack li{background:var(--soft);border:1px solid var(--line);border-radius:999px;padding:2px 11px;font-size:13px;color:var(--muted)}
  h2{font-size:20px;margin:44px 0 10px}
  h3{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:26px 0 6px}
  ol.steps{padding-left:20px;max-width:70ch}
  ul.endpoints{list-style:none;border-top:1px solid var(--line)}
  ul.endpoints li{display:grid;grid-template-columns:62px minmax(0,1.15fr) minmax(0,1fr) auto;gap:12px;align-items:baseline;padding:9px 0;border-bottom:1px solid var(--line)}
  .method{font:700 11px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace}
  .get{color:var(--get)}.post{color:var(--post)}.put{color:var(--put)}.patch{color:var(--patch)}.delete{color:var(--delete)}
  code{font:13px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;overflow-wrap:anywhere}
  code em{font-style:normal;color:var(--muted)}
  .summary{color:var(--muted);font-size:14px}
  .access{justify-self:end;font-size:12px;color:var(--muted);border:1px solid var(--line);border-radius:6px;padding:0 7px;white-space:nowrap}
  .access.public{color:var(--get)}
  footer{margin-top:44px;color:var(--muted);font-size:13px}
  @media (max-width:640px){
    h1{font-size:28px}
    ul.endpoints li{grid-template-columns:52px minmax(0,1fr) auto;row-gap:2px}
    .summary{grid-column:2 / -1;grid-row:2}
    .access{grid-column:3;grid-row:1}
  }
</style>
</head>
<body>
<main>
  <span class="status">REST API · running</span>
  <h1>${escape(about.name)}</h1>
  <p class="lead">${escape(about.description)}.</p>
  <div class="actions">
    <a class="button primary" href="${about.source}">View source on GitHub</a>
    <a class="button" href="${about.healthCheck}">Health check</a>
  </div>
  <ul class="stack" aria-label="Built with">${stack.map((item)=>`<li>${escape(item)}</li>`).join('')}</ul>

  <h2>Getting started</h2>
  <ol class="steps">${steps.map((step)=>`<li>${escape(step)}</li>`).join('')}</ol>

  <h2>${total} endpoints</h2>${groups.map((group)=>`
  <section>
    <h3>${escape(group.title)}</h3>
    <ul class="endpoints">${group.endpoints.map(row).join('')}
    </ul>
  </section>`).join('')}

  <footer>Hosted on a free server that sleeps when idle, so the first request after a quiet spell can take about a minute.</footer>
</main>
</body>
</html>`
