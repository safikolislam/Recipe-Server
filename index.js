const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.mofktee.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // await client.connect();
    const RecipeCollection = client.db("RecipeDB").collection("Recipe");

  
    app.get("/recipe", async (req, res) => {
      const result = await RecipeCollection.find().toArray();
      res.send(result);
    });

   
    app.get("/latest-recipes", async (req, res) => {
      try {
        const result = await RecipeCollection.find()
          .sort({ _id: -1 })
          .limit(6)
          .toArray();
        res.send(result);
      } catch (error) {
        res.status(500).send({ message: "Failed to fetch latest recipes", error });
      }
    });

  
    app.get("/recipe/:id", async (req, res) => {
      const id = req.params.id;
      const recipe = await RecipeCollection.findOne({ _id: new ObjectId(id) });
      res.send(recipe);
    });


   app.post("/recipe", async (req, res) => {
      const newRecipe = req.body;

      const recipeToSave = {
        title: String(newRecipe.title || ""),
        ingredients: String(newRecipe.ingredients || ""),
        instructions: String(newRecipe.instructions || ""),
        prepTime: String(newRecipe.prepTime || ""),
        cuisine: String(newRecipe.cuisine || ""),
        categories: String(newRecipe.categories || ""),
        image: String(newRecipe.image || ""),
        likes: 0, 
      };

      const result = await RecipeCollection.insertOne(recipeToSave);
      res.send(result);
    });
 
    app.delete("/recipe/:id", async (req, res) => {
      const id = req.params.id;
      const result = await RecipeCollection.deleteOne({ _id: new ObjectId(id) });
      res.send(result);
    });


    app.put("/recipe/:id", async (req, res) => {
      const id = req.params.id;
      const updatedRecipe = req.body;
      const updatedData = {};

      for (const [key, value] of Object.entries(updatedRecipe)) {
        updatedData[key] = String(value);
      }

      const result = await RecipeCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updatedData }
      );

      res.send(result);
    });

  
    app.put("/recipe/:id/like", async (req, res) => {
      const { userId } = req.body;
      const id = req.params.id;

      const recipe = await RecipeCollection.findOne({ _id: new ObjectId(id) });
      if (!recipe) {
        return res.status(404).send({ message: "Recipe not found" });
      }

      if (recipe.creatorId === userId) {
        return res.status(400).send({ message: "You cannot like your own recipe" });
      }

      const likedByArr = recipe.likedBy ? recipe.likedBy.split(",") : [];

      if (likedByArr.includes(userId)) {
        return res.status(400).send({ message: "You have already liked this recipe" });
      }

      const newLikes = String(Number(recipe.likes || 0) + 1);
      likedByArr.push(userId);
      const updatedLikedBy = likedByArr.join(",");

      await RecipeCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { likes: newLikes, likedBy: updatedLikedBy } }
      );

      res.send({ likes: newLikes });
    });

    // console.log(" MongoDB Connected & Routes Ready");
  } catch (err) {
    // console.error(" MongoDB connection failed:", err);
  }
}
run().catch(console.dir);

// Root
app.get("/", (req, res) => {
  res.send("Recipe server is running...");
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});


