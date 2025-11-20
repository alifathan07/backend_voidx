import express from "express";
import cors from "cors";
import path from "path";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import 'colors';

import { dashboardRouter } from "./routes/dashboard.js";
import { authRoute } from "./routes/auth.js";
import { apiRoute } from "./routes/api.js";

const PgSession = connectPgSimple(session);
const PORT = process.env.PORT || 3000;

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(process.cwd(), 'public', 'uploads')));

app.set('view engine', 'ejs');

app.use(session({
    store: new PgSession({
        conString: process.env.DATABASE_URL,
        tableName: 'Session',
    }),
    secret: process.env.SESSION_SECRET || 'voidx',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60,
        secure: false
    }
}));

app.use('/dashboard', dashboardRouter);
app.use('/', authRoute);
app.use('/api', apiRoute);

app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

app.listen(PORT, () => console.log(`Server running on port ${PORT}`.blue));

export default app;
