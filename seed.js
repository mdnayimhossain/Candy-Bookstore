import mongoose from "mongoose";
import dotenv from "dotenv";
import Book from "./models/Book.js";
import User from "./models/User.js";

dotenv.config();

const bookCover = (isbn) => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;

const baseBooks = [
    {
        title: "The Great Gatsby",
        author: "F. Scott Fitzgerald",
        price: 12.99,
        description: "A classic American novel exploring wealth, love, and illusion in the Roaring Twenties.",
        category: "Classic",
        isbn: "9780743273565",
        stock: 15
    },
    {
        title: "To Kill a Mockingbird",
        author: "Harper Lee",
        price: 14.99,
        description: "A moving story of justice, compassion, and growing up in the American South.",
        category: "Classic",
        isbn: "9780060935467",
        stock: 20
    },
    {
        title: "1984",
        author: "George Orwell",
        price: 13.50,
        description: "A chilling dystopian masterpiece about surveillance, truth, and rebellion.",
        category: "Dystopian",
        isbn: "9780451524935",
        stock: 18
    },
    {
        title: "Pride and Prejudice",
        author: "Jane Austen",
        price: 11.99,
        description: "A sparkling comedy of manners, family expectations, and unexpected romance.",
        category: "Romance",
        isbn: "9780141439518",
        stock: 25
    },
    {
        title: "The Catcher in the Rye",
        author: "J.D. Salinger",
        price: 10.99,
        description: "Holden Caulfield's unforgettable days wandering through New York City.",
        category: "Classic",
        isbn: "9780316769488",
        stock: 18
    },
    {
        title: "Atomic Habits",
        author: "James Clear",
        price: 16.99,
        description: "An actionable framework for building tiny habits that deliver remarkable results.",
        category: "Self-Help",
        isbn: "9780735211292",
        stock: 30
    },
    {
        title: "The Hobbit",
        author: "J.R.R. Tolkien",
        price: 15.99,
        description: "Bilbo Baggins embarks on an unexpected quest across Middle-earth with dwarves and a wizard.",
        category: "Fantasy",
        isbn: "9780547928227",
        stock: 22
    },
    {
        title: "Dune",
        author: "Frank Herbert",
        price: 18.50,
        description: "An epic science fiction saga of politics, prophecy, and survival on desert planet Arrakis.",
        category: "Sci-Fi",
        isbn: "9780441172719",
        stock: 16
    },
    {
        title: "The Alchemist",
        author: "Paulo Coelho",
        price: 13.99,
        description: "A shepherd journeys across the desert in search of treasure and his personal legend.",
        category: "Fiction",
        isbn: "9780062315007",
        stock: 28
    },
    {
        title: "Sapiens: A Brief History of Humankind",
        author: "Yuval Noah Harari",
        price: 19.99,
        description: "A sweeping exploration of how Homo sapiens shaped societies, empires, and science.",
        category: "History",
        isbn: "9780062316097",
        stock: 14
    },
    {
        title: "The Psychology of Money",
        author: "Morgan Housel",
        price: 16.49,
        description: "Timeless lessons on wealth, greed, happiness, and human behavior around money.",
        category: "Business",
        isbn: "9780857197689",
        stock: 26
    },
    {
        title: "Clean Code",
        author: "Robert C. Martin",
        price: 34.99,
        description: "A practical handbook of agile software craftsmanship and writing maintainable code.",
        category: "Technology",
        isbn: "9780132350884",
        stock: 12
    },
    {
        title: "The Pragmatic Programmer",
        author: "David Thomas & Andrew Hunt",
        price: 36.50,
        description: "Essential principles and practices for modern software developers.",
        category: "Technology",
        isbn: "9780135957059",
        stock: 10
    },
    {
        title: "Brave New World",
        author: "Aldous Huxley",
        price: 12.75,
        description: "A visionary novel of genetic engineering, consumerism, and lost individuality.",
        category: "Dystopian",
        isbn: "9780060850524",
        stock: 19
    },
    {
        title: "Fahrenheit 451",
        author: "Ray Bradbury",
        price: 13.25,
        description: "In a future where books are outlawed, one fireman begins to question everything.",
        category: "Dystopian",
        isbn: "9781451673319",
        stock: 21
    },
    {
        title: "Harry Potter and the Sorcerer's Stone",
        author: "J.K. Rowling",
        price: 14.50,
        description: "A young boy discovers he is a wizard and enters the magical world of Hogwarts.",
        category: "Fantasy",
        isbn: "9780590353427",
        stock: 32
    },
    {
        title: "The Name of the Wind",
        author: "Patrick Rothfuss",
        price: 17.99,
        description: "The riveting tale of Kvothe, a gifted musician and arcane prodigy.",
        category: "Fantasy",
        isbn: "9780756404741",
        stock: 15
    },
    {
        title: "Project Hail Mary",
        author: "Andy Weir",
        price: 18.99,
        description: "A lone astronaut awakens millions of miles from Earth with humanity's fate in his hands.",
        category: "Sci-Fi",
        isbn: "9780593135204",
        stock: 24
    },
    {
        title: "The Martian",
        author: "Andy Weir",
        price: 15.25,
        description: "Stranded on Mars, an astronaut uses ingenuity and science to survive.",
        category: "Sci-Fi",
        isbn: "9780553418026",
        stock: 19
    },
    {
        title: "Ender's Game",
        author: "Orson Scott Card",
        price: 12.99,
        description: "A brilliant child strategist is trained at Battle School to defend Earth.",
        category: "Sci-Fi",
        isbn: "9780812550702",
        stock: 17
    },
    {
        title: "Deep Work",
        author: "Cal Newport",
        price: 15.99,
        description: "Rules for focused success in a distracted digital world.",
        category: "Self-Help",
        isbn: "9781455586691",
        stock: 23
    },
    {
        title: "Thinking, Fast and Slow",
        author: "Daniel Kahneman",
        price: 18.00,
        description: "Nobel laureate Daniel Kahneman explains the two systems that drive human thought.",
        category: "Self-Help",
        isbn: "9780374533557",
        stock: 14
    },
    {
        title: "The 7 Habits of Highly Effective People",
        author: "Stephen R. Covey",
        price: 16.50,
        description: "A principle-centered approach to solving personal and professional challenges.",
        category: "Self-Help",
        isbn: "9781982137274",
        stock: 20
    },
    {
        title: "The Silent Patient",
        author: "Alex Michaelides",
        price: 14.99,
        description: "A psychotherapist becomes obsessed with uncovering why a famous painter stopped speaking.",
        category: "Mystery",
        isbn: "9781250301697",
        stock: 27
    },
    {
        title: "Gone Girl",
        author: "Gillian Flynn",
        price: 13.99,
        description: "A gripping psychological thriller about a sudden disappearance and dark secrets.",
        category: "Mystery",
        isbn: "9780307588371",
        stock: 16
    },
    {
        title: "The Girl with the Dragon Tattoo",
        author: "Stieg Larsson",
        price: 15.49,
        description: "A journalist and a brilliant hacker investigate a decades-old family mystery.",
        category: "Mystery",
        isbn: "9780307454546",
        stock: 13
    },
    {
        title: "And Then There Were None",
        author: "Agatha Christie",
        price: 11.49,
        description: "Ten strangers invited to an isolated island face a chilling mystery.",
        category: "Mystery",
        isbn: "9780062073488",
        stock: 24
    },
    {
        title: "Murder on the Orient Express",
        author: "Agatha Christie",
        price: 11.99,
        description: "Hercule Poirot solves a snowbound murder aboard a luxury European train.",
        category: "Mystery",
        isbn: "9780062693662",
        stock: 21
    },
    {
        title: "The Kite Runner",
        author: "Khaled Hosseini",
        price: 14.25,
        description: "An unforgettable story of friendship, betrayal, and redemption in Afghanistan.",
        category: "Fiction",
        isbn: "9781594631931",
        stock: 19
    },
    {
        title: "A Thousand Splendid Suns",
        author: "Khaled Hosseini",
        price: 14.75,
        description: "Two women bound by fate find courage and hope across turbulent decades.",
        category: "Fiction",
        isbn: "9781594483851",
        stock: 17
    },
    {
        title: "The Book Thief",
        author: "Markus Zusak",
        price: 13.99,
        description: "A young girl finds solace in stolen books during World War II Germany.",
        category: "Fiction",
        isbn: "9780375842207",
        stock: 22
    },
    {
        title: "Life of Pi",
        author: "Yann Martel",
        price: 13.50,
        description: "A boy survives a shipwreck adrift on the Pacific Ocean with a Bengal tiger.",
        category: "Fiction",
        isbn: "9780156027328",
        stock: 15
    },
    {
        title: "The Little Prince",
        author: "Antoine de Saint-Exupery",
        price: 9.99,
        description: "A poetic fable about love, friendship, and seeing with the heart.",
        category: "Classic",
        isbn: "9780156012195",
        stock: 35
    },
    {
        title: "Crime and Punishment",
        author: "Fyodor Dostoevsky",
        price: 14.99,
        description: "A profound psychological study of guilt, morality, and redemption in St. Petersburg.",
        category: "Classic",
        isbn: "9780143107637",
        stock: 11
    },
    {
        title: "Jane Eyre",
        author: "Charlotte Bronte",
        price: 11.50,
        description: "An orphaned governess seeks independence, integrity, and love at Thornfield Hall.",
        category: "Romance",
        isbn: "9780141441146",
        stock: 18
    },
    {
        title: "The Fault in Our Stars",
        author: "John Green",
        price: 12.49,
        description: "A deeply moving love story of two teenagers who meet at a support group.",
        category: "Romance",
        isbn: "9780142424179",
        stock: 26
    },
    {
        title: "Me Before You",
        author: "Jojo Moyes",
        price: 12.99,
        description: "An unexpected bond transforms two very different lives in a small English town.",
        category: "Romance",
        isbn: "9780143124542",
        stock: 16
    },
    {
        title: "Educated",
        author: "Tara Westover",
        price: 16.25,
        description: "A remarkable memoir of self-invention, resilience, and the power of learning.",
        category: "Biography",
        isbn: "9780399590504",
        stock: 20
    },
    {
        title: "Becoming",
        author: "Michelle Obama",
        price: 17.50,
        description: "An intimate memoir chronicling a journey from Chicago's South Side to the White House.",
        category: "Biography",
        isbn: "9781524763138",
        stock: 18
    },
    {
        title: "Steve Jobs",
        author: "Walter Isaacson",
        price: 19.49,
        description: "The authoritative biography of Apple's visionary co-founder.",
        category: "Biography",
        isbn: "9781451648539",
        stock: 14
    },
    {
        title: "Zero to One",
        author: "Peter Thiel",
        price: 15.99,
        description: "Notes on startups, innovation, and building companies that create new things.",
        category: "Business",
        isbn: "9780804139298",
        stock: 23
    },
    {
        title: "The Lean Startup",
        author: "Eric Ries",
        price: 17.25,
        description: "How today's entrepreneurs use continuous innovation to build successful businesses.",
        category: "Business",
        isbn: "9780307887894",
        stock: 19
    },
    {
        title: "Rich Dad Poor Dad",
        author: "Robert T. Kiyosaki",
        price: 12.99,
        description: "Key lessons on financial literacy, investing, and building assets.",
        category: "Business",
        isbn: "9781612680194",
        stock: 29
    },
    {
        title: "Designing Data-Intensive Applications",
        author: "Martin Kleppmann",
        price: 42.00,
        description: "The big ideas behind reliable, scalable, and maintainable distributed systems.",
        category: "Technology",
        isbn: "9781449373320",
        stock: 9
    },
    {
        title: "Eloquent JavaScript",
        author: "Marijn Haverbeke",
        price: 29.99,
        description: "A modern introduction to JavaScript, web programming, and Node.js.",
        category: "Technology",
        isbn: "9781593279509",
        stock: 15
    },
    {
        title: "Guns, Germs, and Steel",
        author: "Jared Diamond",
        price: 17.99,
        description: "A Pulitzer-winning look at the geographic forces that shaped human history.",
        category: "History",
        isbn: "9780393354324",
        stock: 12
    },
    {
        title: "The Silk Roads",
        author: "Peter Frankopan",
        price: 18.75,
        description: "A fresh global history told through the trade routes linking East and West.",
        category: "History",
        isbn: "9781101912379",
        stock: 13
    },
    {
        title: "A Brief History of Time",
        author: "Stephen Hawking",
        price: 14.99,
        description: "From the Big Bang to black holes, a landmark journey through cosmology.",
        category: "History",
        isbn: "9780553380163",
        stock: 21
    },
    {
        title: "The Midnight Library",
        author: "Matt Haig",
        price: 14.49,
        description: "Between life and death lies a library where every book offers another life to try.",
        category: "Fiction",
        isbn: "9780525559474",
        stock: 25
    },
    {
        title: "The Song of Achilles",
        author: "Madeline Miller",
        price: 14.99,
        description: "A luminous retelling of Greek myth, friendship, and devotion during the Trojan War.",
        category: "Fantasy",
        isbn: "9780062060624",
        stock: 20
    }
].map((book) => ({
    ...book,
    cover: bookCover(book.isbn)
}));

const editions = [
    "Collector's Edition",
    "Annotated Edition",
    "Deluxe Hardcover",
    "Paperback Classic",
    "Revised Edition",
    "Reader's Choice",
    "Special Print",
    "International Edition",
    "Illustrated Edition",
    "Pocket Edition",
    "Library Binding",
    "Anniversary Edition",
    "Expanded Edition",
    "Unabridged Edition",
    "Study Guide Edition",
    "Heritage Edition",
    "Modern Reprint",
    "Complete Edition",
    "Essential Edition"
];

const buildCatalogBooks = (targetCount = 50000) => {
    const books = [...baseBooks];
    let counter = 1;

    while (books.length < targetCount) {
        const template = baseBooks[books.length % baseBooks.length];
        const edition = editions[Math.floor((books.length - baseBooks.length) / baseBooks.length) % editions.length];
        const serial = String(counter).padStart(5, "0");

        books.push({
            title: `${template.title} — ${edition} #${serial}`,
            author: template.author,
            price: Number((template.price + ((counter % 7) * 0.75)).toFixed(2)),
            description: `${template.description} (${edition}, Catalog #${serial})`,
            category: template.category,
            isbn: template.isbn,
            stock: 8 + (counter % 25),
            cover: template.cover
        });
        counter++;
    }

    return books;
};

const sampleBooks = buildCatalogBooks(50000);

const ensureUser = async ({ name, email, password, role }) => {
    const existing = await User.findOne({ email });
    if (!existing) {
        await User.create({ name, email, password, role });
        console.log(`Created ${role} account: ${email}`);
    } else {
        console.log(`Account already exists: ${email}`);
    }
};

const seedDatabase = async () => {
    try {
        const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
        if (!mongoUri) {
            throw new Error("Missing MONGO_URI in .env file");
        }

        await mongoose.connect(mongoUri);
        console.log("Connected to MongoDB");

        await Book.deleteMany({});
        console.log("Cleared existing books");

        const BATCH_SIZE = 5000;
        for (let i = 0; i < sampleBooks.length; i += BATCH_SIZE) {
            await Book.insertMany(sampleBooks.slice(i, i + BATCH_SIZE), { ordered: false });
        }
        console.log(`Inserted ${sampleBooks.length} sample books`);

        await ensureUser({
            name: "Candy Admin",
            email: "admin@bookstore.com",
            password: "admin123",
            role: "admin"
        });

        await ensureUser({
            name: "Demo Reader",
            email: "user@bookstore.com",
            password: "user123",
            role: "user"
        });

        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.error("Error seeding database:", error.message);
        process.exit(1);
    }
};

seedDatabase();
