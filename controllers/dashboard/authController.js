import { prisma } from "../../db.js";
import bcrypt from "bcryptjs";

export const loginPage =  (req , res) => {
    res.render("auth/login");
}
// export const login = (req, res) => {
//     const { email, password } = req.body;
//     if (email === "demo@voidx.ma" && password === "demo") {
//         res.redirect("/");
//     } else {
//         res.redirect("/login");
//     } 
// }exp
export const register = async (req, res) => {
    try {
        const { username, password } = req.body;
        const hashedPass = await bcrypt.hash(password, 10);
        const user = await prisma.users.create({
            data: {
                username: username,
                password: hashedPass
            }
        })
        if (user) {
            res.json({ message: "User registered successfully" });
            console.log('User registered successfully');
        } else {
            res.json({ message: "User registration failed" });
        }
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Internal server error" });
    }
}
export const fetchUsers = async (req, res) => {
    try {
        const users = await prisma.users.findMany();
        res.json(users);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Internal server error" });
    }
}

export const login = async (req, res) => {
    try {
        const { username } = req.body;

        const user = await prisma.users.findUnique({ where: { username } });
        if (!user) return res.status(400).json({ message: "Invalid username or password" });

     

        req.session.user = { id: user.id, username: user.username };

        // Save session and redirect
        req.session.save(err => {
            if (err) {
                console.error(err);
                return res.status(500).json({ message: "Session save error" });
            }

            console.log("User logged in successfully:", req.session.user);
            res.redirect('/dashboard'); // ✅ Only one response
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};
export const logout = (req, res) => {
    req.session.destroy(err => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: "Logout error" });
        }
        res.redirect('/login');
    });
}

