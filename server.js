// ==========================================
// SIMPLE TODO API (MongoDB version)
// ==========================================

const express = require("express");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Logger
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  if (req.url === "/") {
    res.json({ message: "GO" });
  } else {
    next();
  }
});

// ==========================================
// MONGODB CONNECTION + TODO MODEL
// ==========================================

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });

const todoSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, default: "" },
  completed: { type: Boolean, default: false },
  createdAt: { type: String },
  updatedAt: { type: String }
});

const Todo = mongoose.model("Todo", todoSchema);

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// ==========================================
// ROUTES
// ==========================================

// Home - API Info
app.get("/", (req, res) => {
  res.json({
    name: "Simple Todo API",
    version: "1.0.0",
    endpoints: {
      "GET /api/todos": "Get all todos",
      "GET /api/todos/:id": "Get todo by ID",
      "POST /api/todos": "Create new todo",
      "PUT /api/todos/:id": "Update todo",
      "PATCH /api/todos/:id/toggle": "Toggle todo completion",
      "DELETE /api/todos/:id": "Delete todo",
    },
  });
});

// GET all todos
app.get("/api/todos", async (req, res) => {
  try {
    const { status } = req.query;
    let filter = {};
    if (status === "completed") filter.completed = true;
    if (status === "pending") filter.completed = false;

    const todos = await Todo.find(filter);

    res.json({
      success: true,
      count: todos.length,
      data: todos,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET todo by ID
app.get("/api/todos/:id", async (req, res) => {
  try {
    const todo = await Todo.findOne({ id: req.params.id });
    if (!todo) {
      return res.status(404).json({ success: false, error: "Todo not found" });
    }
    res.json({ success: true, data: todo });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// CREATE todo
app.post("/api/todos", async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title) return res.status(400).json({ success: false, error: "Title is required" });

    const newTodo = new Todo({
      id: generateId(),
      title,
      description: description || "",
      completed: false,
      createdAt: new Date().toISOString()
    });

    await newTodo.save();

    res.status(201).json({
      success: true,
      message: "Todo created successfully",
      data: newTodo,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// UPDATE todo
app.put("/api/todos/:id", async (req, res) => {
  try {
    const { title, description, completed } = req.body;
    if (!title) return res.status(400).json({ success: false, error: "Title is required" });

    const todo = await Todo.findOneAndUpdate(
      { id: req.params.id },
      {
        title,
        description: description || "",
        completed: completed || false,
        updatedAt: new Date().toISOString()
      },
      { new: true }
    );

    if (!todo) return res.status(404).json({ success: false, error: "Todo not found" });

    res.json({
      success: true,
      message: "Todo updated successfully",
      data: todo,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// TOGGLE todo completion
app.patch("/api/todos/:id/toggle", async (req, res) => {
  try {
    const todo = await Todo.findOne({ id: req.params.id });
    if (!todo) return res.status(404).json({ success: false, error: "Todo not found" });

    todo.completed = !todo.completed;
    todo.updatedAt = new Date().toISOString();
    await todo.save();

    res.json({
      success: true,
      message: `Todo marked as ${todo.completed ? "completed" : "pending"}`,
      data: todo,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE todo
app.delete("/api/todos/:id", async (req, res) => {
  try {
    const todo = await Todo.findOneAndDelete({ id: req.params.id });
    if (!todo) return res.status(404).json({ success: false, error: "Todo not found" });

    res.json({
      success: true,
      message: "Todo deleted successfully",
      data: todo,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// ERROR HANDLERS
// ==========================================

app.use((req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: "Internal server error" });
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
  console.log(`\n🚀 Todo API running at http://localhost:${PORT}/`);
  console.log(`\n📚 Visit http://localhost:${PORT}/ for API documentation`);
  console.log(`\n📝 Test Commands:`);
  console.log(`\nCreate todo:`);
  console.log(`  curl -X POST http://localhost:${PORT}/api/todos \\`);
  console.log(`    -H "Content-Type: application/json" \\`);
  console.log(`    -d '{"title":"Learn Node.js","description":"Complete all tutorials"}'`);
  console.log(`\nGet all todos:`);
  console.log(`  curl http://localhost:${PORT}/api/todos`);
  console.log(`\nToggle completion (replace ID):`);
  console.log(`  curl -X PATCH http://localhost:${PORT}/api/todos/YOUR_TODO_ID/toggle`);
  console.log(`\n⏹️  Press Ctrl+C to stop\n`);
});
