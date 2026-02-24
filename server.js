const express = require("express");
const bodyParser = require("body-parser");
const crypto = require("crypto");
const mongoose = require("mongoose");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));


// ================= MONGODB CONNECTION =================
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("MongoDB connected"))
.catch(err => console.log("MongoDB error:", err));


// ================= USER SCHEMA =================
const userSchema = new mongoose.Schema({
    username: String,
    password: String
});

const User = mongoose.model("User", userSchema);


// ================= TEXT SCHEMA =================
const textSchema = new mongoose.Schema({
    username: String,
    encryptedText: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Text = mongoose.model("Text", textSchema);


// ================= HOMEPAGE ROUTE (IMPORTANT FOR RENDER) =================
app.get("/", (req, res) => {
    res.redirect("/login.html");
});


// ================= SIGNUP ROUTE =================
app.post("/signup", async (req, res) => {
    try {
        const { username, password } = req.body;

        const existingUser = await User.findOne({ username });

        if (existingUser) {
            return res.send("User already exists. Please login.");
        }

        const newUser = new User({ username, password });
        await newUser.save();

        res.send("Signup successful! Now login.");
    } catch (error) {
        res.send("Signup error.");
    }
});


// ================= LOGIN ROUTE =================
app.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        const user = await User.findOne({ username, password });

        if (user) {
            res.redirect("/dashboard.html");
        } else {
            res.send("Invalid login.");
        }
    } catch (error) {
        res.send("Login error.");
    }
});


// ================= ENCRYPT + STORE NOTE =================
app.post("/encrypt", async (req, res) => {
    try {
        const text = req.body.text;
        const username = req.body.username;

        const algorithm = "aes-256-cbc";
        const key = crypto.createHash("sha256").update("secretkey").digest();
        const iv = Buffer.alloc(16, 0);

        const cipher = crypto.createCipheriv(algorithm, key, iv);
        let encrypted = cipher.update(text, "utf8", "hex");
        encrypted += cipher.final("hex");

        const newText = new Text({
            username: username,
            encryptedText: encrypted
        });

        await newText.save();

        res.redirect("/dashboard.html");
    } catch (error) {
        res.send("Encryption error.");
    }
});


// ================= FETCH USER NOTES =================
app.get("/texts/:username", async (req, res) => {
    try {
        const username = req.params.username;
        const texts = await Text.find({ username }).sort({ createdAt: -1 });
        res.json(texts);
    } catch (error) {
        res.send("Error fetching notes.");
    }
});


// ================= DELETE NOTE =================
app.get("/delete/:id", async (req, res) => {
    try {
        await Text.findByIdAndDelete(req.params.id);
        res.redirect("/dashboard.html");
    } catch (error) {
        res.send("Delete error.");
    }
});


// ================= EDIT NOTE =================
app.post("/edit/:id", async (req, res) => {
    try {
        const updatedText = req.body.text;

        await Text.findByIdAndUpdate(req.params.id, {
            encryptedText: updatedText
        });

        res.redirect("/dashboard.html");
    } catch (error) {
        res.send("Edit error.");
    }
});


// ================= SERVER START =================
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});