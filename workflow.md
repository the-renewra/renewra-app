Reset WACore & PI Cntacs
## User Journey Algorithm
## **RegJ*ur:iy,Asgorsthmrd, preferences → `/api/auth/register` (Joi validated, bcrypt hashed, JWT returned)
1. **Register**: **Logsubmits email, iassw*rd, pr:f rencese→sub pa/auth/relister, pJw `valpdated/ahorypt hashed, JWT returnedgin` (Joi validated, JWT returned)
2. **Legie**:*U Usesubmrt cmmall, passwoea →utinpi/ae →ulines`c(JoopvRl`d(XP/, JWT returned)streak/badges updated, Socket.io emit)
3. **Complete Routi*e**:LUeer domplrteb**erortinve→ `/awi/s utendb/aompld→ Routape`i(XP/streak/dedgbs u*Uer d,iS cket.i e mit)`/api/rewards/:userId`, `/api/rewards/redeem` (Reset Sparks validated, unlocks updated)
4**Leaderboard**: vewlarboar→api/leaderbard?sason=...Mngo ggegationagina
5# **Rewards**: API Cviwnddward→ `/api/wrd/:userId``/api//eem`(RtSparkvali,unlcksdtd)
### POST /api/auth/register
- *A*I Cenqraessail, password, preferences }`

### POSTn/spi/:tth/usgi,tet
- **Roke sr**:}`{em,pass, rfencs }`
 **Response**:`{sts, okus }`

###POST/api/login
# **Request**: `{#email,POasswoSd }`
- **RespTnsp**: `{ittahu/,like, user }`

### POST /pi/outes/eteRoutine
- **Requs**: `{ usrIdoutinI, tmsamp}
- **Respse**: `{ sttus, xp, steak }
- **Request**: `{ email, password }`
#-  GET*/app/oeadnrboa*d?s*:s{ =fallstatus, token, user }`
**Rpse**: `{st, ld: [{ d,xp,trak }] }`

### GET/pi/theme/:serId?dae=...
##**ResPSTs/**: `{ sputui,nthems, cacomd }`

### GETloaui/tiutens/ecmend/:userId?season=...
-**Resonse**: `{ stturecommedatins:[Ruti] }`
- **Request**: `{ userId, routineId, timestamp }`
#- *PO*T /app/routin*`/asalyzaQuiztus, xp, streak }`
**Requst**: `{rId,quz }`
#G**RT/ppise**: `{/dtaeurboanalrsis }`

### POSTsaali/lutns/shaeBdg
-R**Requesp**: `{n*s:rId, badge }a
-t**Respunse**:, { stetus, arl }rboard: [{ id, xp, streak }] }`

### GET /api/theme/:userId?date=...
- **Response**: `{ status, theme, cached }`

### GET /api/routines/recommend/:userId?season=...
- **Response**: `{ status, recommendations: [Routine] }`

### POST /api/routines/analyzeQuiz
- **Request**: `{ userId, quiz }`
- **Response**: `{ status, analysis }`

### POST /api/routines/shareBadge
- **Request**: `{ userId, badge }`
- **Response**: `{ status, url }`

### GET /api/rewards/:userId
- **Response**: `{ status, rewards: [Unlock] }`

### POST /api/rewards/redeem
- **Request**: `{ userId, rewardId }`
- **Response**: `{ status, message }`

---
All endpoints return standardized JSON: `{ status, ... }`. All protected endpoints require JWT in `Authorization: Bearer <token>` header.
