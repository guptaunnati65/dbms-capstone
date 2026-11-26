const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('../config/db');
const User = require('../models/User');
const Member = require('../models/Member');
const Book = require('../models/Book');
const Transaction = require('../models/Transaction');
const Reservation = require('../models/Reservation');
const Fine = require('../models/Fine');
const Setting = require('../models/Setting');

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);
const daysFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

const seedData = async () => {
  await Promise.all([
    User.deleteMany({}),
    Member.deleteMany({}),
    Book.deleteMany({}),
    Transaction.deleteMany({}),
    Reservation.deleteMany({}),
    Fine.deleteMany({}),
    Setting.deleteMany({}),
  ]);

  await Setting.create({
    key: 'library_config',
    libraryName: 'Athenaeum Smart Library',
    defaultBorrowDays: 14,
    finePerDay: 1.5,
    maxBooksPerMember: 5,
    reservationHoldDays: 3,
    allowStudentSelfReserve: true,
    contactEmail: 'library@athenaeum.edu',
  });

  // 1. Staff Users
  const adminUser = await User.create({
    name: 'Dr. Eleanor Vance',
    email: 'admin@athenaeum.edu',
    password: 'Password@123',
    role: 'admin',
    phone: '+1 (555) 201-8890',
    department: 'Library Administration',
    course: 'Chief Librarian',
  });

  const librarianUser = await User.create({
    name: 'Marcus Sterling',
    email: 'librarian@athenaeum.edu',
    password: 'Password@123',
    role: 'librarian',
    phone: '+1 (555) 304-4412',
    department: 'Circulation & Archives',
    course: 'Senior Librarian',
  });

  // 2. Members + Student Users
  const memberSpecs = [
    {
      fullName: 'Aarav Sharma',
      studentId: 'STU-2026-1001',
      email: 'aarav.sharma@athenaeum.edu',
      phone: '+1 (555) 412-9081',
      department: 'Computer Science',
      course: 'B.Tech AI & Data Science',
      status: 'active',
    },
    {
      fullName: 'Maya Patel',
      studentId: 'STU-2026-1002',
      email: 'maya.patel@athenaeum.edu',
      phone: '+1 (555) 488-2219',
      department: 'Literature',
      course: 'B.A. English Honours',
      status: 'active',
    },
    {
      fullName: 'Liam Chen',
      studentId: 'STU-2026-1003',
      email: 'liam.chen@athenaeum.edu',
      phone: '+1 (555) 519-3304',
      department: 'Mathematics',
      course: 'M.Sc. Applied Mathematics',
      status: 'active',
    },
    {
      fullName: 'Sophia Rodriguez',
      studentId: 'STU-2026-1004',
      email: 'sophia.rodriguez@athenaeum.edu',
      phone: '+1 (555) 602-7745',
      department: 'Design',
      course: 'B.Des Interaction Design',
      status: 'active',
    },
    {
      fullName: 'Noah Williams',
      studentId: 'STU-2026-1005',
      email: 'noah.williams@athenaeum.edu',
      phone: '+1 (555) 791-1182',
      department: 'Physics',
      course: 'B.Sc. Astrophysics',
      status: 'active',
    },
    {
      fullName: 'Zara Al-Mansoor',
      studentId: 'STU-2026-1006',
      email: 'zara.almansoor@athenaeum.edu',
      phone: '+1 (555) 833-6520',
      department: 'Business',
      course: 'MBA Technology Management',
      status: 'inactive',
    },
  ];

  const members = [];
  for (const spec of memberSpecs) {
    const member = await Member.create({
      ...spec,
      registrationDate: daysAgo(Math.floor(Math.random() * 120) + 30),
    });
    const studentUser = await User.create({
      name: spec.fullName,
      email: spec.email,
      password: 'Password@123',
      role: 'student',
      phone: spec.phone,
      department: spec.department,
      course: spec.course,
      studentId: spec.studentId,
      isActive: spec.status === 'active',
      memberProfile: member._id,
    });
    member.user = studentUser._id;
    await member.save();
    members.push(member);
  }

  // 3. Books Catalogue (12 curated academic & literary titles)
  const bookSpecs = [
    {
      title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
      author: 'Robert C. Martin',
      isbn: '978-0132350884',
      category: 'Computer Science',
      publisher: 'Prentice Hall',
      publicationYear: 2008,
      description:
        'A practical guide to writing readable, maintainable, and clean software through real-world refactoring case studies and engineering heuristics.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg',
      totalCopies: 5,
      availableCopies: 3,
      shelfLocation: 'CS-A1-04',
    },
    {
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      isbn: '978-1449373320',
      category: 'Computer Science',
      publisher: "O'Reilly Media",
      publicationYear: 2017,
      description:
        'Deep dive into the principles behind scalable, reliable, and maintainable distributed data systems, replication, partitioning, and stream processing.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9781449373320-L.jpg',
      totalCopies: 3,
      availableCopies: 0, // Unavailable so students can reserve it!
      shelfLocation: 'CS-B2-11',
    },
    {
      title: 'The Design of Everyday Things',
      author: 'Don Norman',
      isbn: '978-0465050659',
      category: 'Design',
      publisher: 'Basic Books',
      publicationYear: 2013,
      description:
        'Foundational exploration of human-centered design, affordances, signifiers, conceptual models, and intuitive user interfaces.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9780465050659-L.jpg',
      totalCopies: 4,
      availableCopies: 3,
      shelfLocation: 'DS-C1-02',
    },
    {
      title: 'Introduction to Algorithms',
      author: 'Thomas H. Cormen',
      isbn: '978-0262046305',
      category: 'Computer Science',
      publisher: 'MIT Press',
      publicationYear: 2022,
      description:
        'Comprehensive textbook covering data structures, graph algorithms, dynamic programming, amortized analysis, and NP-completeness.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9780262046305-L.jpg',
      totalCopies: 6,
      availableCopies: 4,
      shelfLocation: 'CS-A1-01',
    },
    {
      title: 'Sapiens: A Brief History of Humankind',
      author: 'Yuval Noah Harari',
      isbn: '978-0062316097',
      category: 'History',
      publisher: 'Harper',
      publicationYear: 2015,
      description:
        'A sweeping narrative tracing humanity from the Cognitive Revolution through the Agricultural and Scientific Revolutions to the modern era.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg',
      totalCopies: 4,
      availableCopies: 2,
      shelfLocation: 'HS-D3-08',
    },
    {
      title: 'A Brief History of Time',
      author: 'Stephen Hawking',
      isbn: '978-0553380163',
      category: 'Science',
      publisher: 'Bantam Books',
      publicationYear: 1998,
      description:
        'Landmark cosmology book explaining black holes, quantum mechanics, spacetime curvature, and the origins of the universe.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9780553380163-L.jpg',
      totalCopies: 3,
      availableCopies: 2,
      shelfLocation: 'SC-E1-05',
    },
    {
      title: 'Thinking, Fast and Slow',
      author: 'Daniel Kahneman',
      isbn: '978-0374533557',
      category: 'Psychology',
      publisher: 'Farrar, Straus and Giroux',
      publicationYear: 2013,
      description:
        'Nobel laureate Daniel Kahneman examines the two systems that drive human thought, cognitive biases, and rational decision-making.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9780374533557-L.jpg',
      totalCopies: 3,
      availableCopies: 0, // Also unavailable for reservation demo!
      shelfLocation: 'PS-F2-09',
    },
    {
      title: 'Linear Algebra Done Right',
      author: 'Sheldon Axler',
      isbn: '978-3319110790',
      category: 'Mathematics',
      publisher: 'Springer',
      publicationYear: 2015,
      description:
        'A determinant-free approach to linear algebra emphasizing vector spaces, linear maps, eigenvalues, and inner product spaces.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9783319110790-L.jpg',
      totalCopies: 4,
      availableCopies: 3,
      shelfLocation: 'MA-G1-03',
    },
    {
      title: '1984',
      author: 'George Orwell',
      isbn: '978-0451524935',
      category: 'Literature',
      publisher: 'Signet Classic',
      publicationYear: 1961,
      description:
        'Classic dystopian novel exploring surveillance, totalitarianism, truth, and individual resistance in Oceania.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg',
      totalCopies: 5,
      availableCopies: 4,
      shelfLocation: 'LT-H2-14',
    },
    {
      title: 'Atomic Habits',
      author: 'James Clear',
      isbn: '978-0735211292',
      category: 'Business',
      publisher: 'Avery',
      publicationYear: 2018,
      description:
        'An actionable framework for building good habits and breaking bad ones through tiny, compounding 1% daily improvements.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg',
      totalCopies: 4,
      availableCopies: 3,
      shelfLocation: 'BS-J1-06',
    },
    {
      title: 'Zero to One',
      author: 'Peter Thiel',
      isbn: '978-0804139298',
      category: 'Business',
      publisher: 'Crown Business',
      publicationYear: 2014,
      description:
        'Insights on startups, technological innovation, monopoly dynamics, and building products that create genuinely new value.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9780804139298-L.jpg',
      totalCopies: 3,
      availableCopies: 3,
      shelfLocation: 'BS-J1-10',
    },
    {
      title: 'Pride and Prejudice',
      author: 'Jane Austen',
      isbn: '978-0141439518',
      category: 'Literature',
      publisher: 'Penguin Classics',
      publicationYear: 2002,
      description:
        'Beloved Georgian-era novel of manners examining class, marriage, first impressions, and personal growth.',
      coverImage: 'https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg',
      totalCopies: 4,
      availableCopies: 4,
      shelfLocation: 'LT-H1-03',
    },
  ];

  const books = await Book.insertMany(
    bookSpecs.map((b) => ({ ...b, addedBy: librarianUser._id }))
  );

  // 4. Historical Returned Transactions (spanning last 5 months for rich Recharts monthly graph)
  const historicalLoans = [
    { book: books[0], member: members[0], issue: daysAgo(135), due: daysAgo(121), ret: daysAgo(123), fine: 0 },
    { book: books[2], member: members[3], issue: daysAgo(128), due: daysAgo(114), ret: daysAgo(116), fine: 0 },
    { book: books[4], member: members[1], issue: daysAgo(102), due: daysAgo(88), ret: daysAgo(85), fine: 4.5 },
    { book: books[7], member: members[2], issue: daysAgo(95), due: daysAgo(81), ret: daysAgo(82), fine: 0 },
    { book: books[8], member: members[1], issue: daysAgo(70), due: daysAgo(56), ret: daysAgo(58), fine: 0 },
    { book: books[9], member: members[4], issue: daysAgo(62), due: daysAgo(48), ret: daysAgo(45), fine: 4.5 },
    { book: books[3], member: members[0], issue: daysAgo(40), due: daysAgo(26), ret: daysAgo(27), fine: 0 },
    { book: books[5], member: members[4], issue: daysAgo(35), due: daysAgo(21), ret: daysAgo(19), fine: 3.0 },
    { book: books[10], member: members[2], issue: daysAgo(18), due: daysAgo(4), ret: daysAgo(5), fine: 0 },
  ];

  const createdHistTx = [];
  for (const h of historicalLoans) {
    const tx = await Transaction.create({
      book: h.book._id,
      member: h.member._id,
      issuedBy: librarianUser._id,
      returnedTo: librarianUser._id,
      issueDate: h.issue,
      dueDate: h.due,
      returnDate: h.ret,
      status: 'returned',
      fineAmount: h.fine,
    });
    createdHistTx.push({ tx, ...h });
  }

  // Create Fine records for returned late historical transactions
  await Fine.create({
    transaction: createdHistTx[2].tx._id,
    member: createdHistTx[2].member._id,
    book: createdHistTx[2].book._id,
    amount: 4.5,
    daysOverdue: 3,
    status: 'paid',
    paidAt: daysAgo(84),
    recordedBy: librarianUser._id,
    paymentMethod: 'card',
    notes: 'Settled at circulation desk',
  });

  await Fine.create({
    transaction: createdHistTx[5].tx._id,
    member: createdHistTx[5].member._id,
    book: createdHistTx[5].book._id,
    amount: 4.5,
    daysOverdue: 3,
    status: 'pending',
    notes: 'Late return (3 days overdue @ $1.5/day)',
  });

  await Fine.create({
    transaction: createdHistTx[7].tx._id,
    member: createdHistTx[7].member._id,
    book: createdHistTx[7].book._id,
    amount: 3.0,
    daysOverdue: 2,
    status: 'pending',
    notes: 'Late return (2 days overdue @ $1.5/day)',
  });

  // 5. Active & Overdue Transactions (matching book availableCopies deductions)
  // Book 0 (Clean Code: 5 total, 3 avail -> 2 active)
  await Transaction.create([
    {
      book: books[0]._id,
      member: members[0]._id, // Aarav has active loan
      issuedBy: librarianUser._id,
      issueDate: daysAgo(5),
      dueDate: daysFromNow(9),
      status: 'issued',
    },
    {
      book: books[0]._id,
      member: members[2]._id,
      issuedBy: librarianUser._id,
      issueDate: daysAgo(20),
      dueDate: daysAgo(6),
      status: 'overdue',
    },
    // Book 1 (DDIA: 3 total, 0 avail -> 3 active)
    {
      book: books[1]._id,
      member: members[2]._id,
      issuedBy: librarianUser._id,
      issueDate: daysAgo(10),
      dueDate: daysFromNow(4),
      status: 'issued',
    },
    {
      book: books[1]._id,
      member: members[3]._id,
      issuedBy: librarianUser._id,
      issueDate: daysAgo(18),
      dueDate: daysAgo(4),
      status: 'overdue',
    },
    {
      book: books[1]._id,
      member: members[4]._id,
      issuedBy: adminUser._id,
      issueDate: daysAgo(3),
      dueDate: daysFromNow(11),
      status: 'issued',
    },
    // Book 2 (Design of Everyday Things: 4 total, 3 avail -> 1 active)
    {
      book: books[2]._id,
      member: members[0]._id, // Aarav has 1 overdue loan too!
      issuedBy: librarianUser._id,
      issueDate: daysAgo(17),
      dueDate: daysAgo(3),
      status: 'overdue',
    },
    // Book 6 (Thinking Fast and Slow: 3 total, 0 avail -> 3 active)
    {
      book: books[6]._id,
      member: members[1]._id,
      issuedBy: librarianUser._id,
      issueDate: daysAgo(7),
      dueDate: daysFromNow(7),
      status: 'issued',
    },
    {
      book: books[6]._id,
      member: members[3]._id,
      issuedBy: librarianUser._id,
      issueDate: daysAgo(9),
      dueDate: daysFromNow(5),
      status: 'issued',
    },
    {
      book: books[6]._id,
      member: members[4]._id,
      issuedBy: librarianUser._id,
      issueDate: daysAgo(16),
      dueDate: daysAgo(2),
      status: 'overdue',
    },
  ]);

  // Give Aarav a pending fine on one earlier returned transaction so student fine view has data
  const aaravLateTx = await Transaction.create({
    book: books[8]._id,
    member: members[0]._id,
    issuedBy: librarianUser._id,
    returnedTo: librarianUser._id,
    issueDate: daysAgo(29),
    dueDate: daysAgo(15),
    returnDate: daysAgo(13),
    status: 'returned',
    fineAmount: 3.0,
  });

  await Fine.create({
    transaction: aaravLateTx._id,
    member: members[0]._id,
    book: books[8]._id,
    amount: 3.0,
    daysOverdue: 2,
    status: 'pending',
    notes: 'Late return (2 days overdue @ $1.5/day)',
  });

  // 6. Reservations
  await Reservation.create([
    {
      book: books[1]._id, // Designing Data-Intensive Applications (0 avail)
      member: members[0]._id, // Aarav
      user: members[0].user,
      requestDate: daysAgo(2),
      status: 'pending',
      notes: 'Needed for Distributed Systems coursework',
    },
    {
      book: books[6]._id, // Thinking Fast & Slow (0 avail)
      member: members[0]._id, // Aarav
      user: members[0].user,
      requestDate: daysAgo(4),
      expiryDate: daysFromNow(2),
      status: 'ready',
      notified: true,
      notes: 'Hold shelf #2 at main circulation desk',
    },
    {
      book: books[1]._id,
      member: members[1]._id, // Maya
      user: members[1].user,
      requestDate: daysAgo(1),
      status: 'pending',
    },
  ]);

  console.log('Database seeded successfully!');
  console.log('Demo Accounts (Password: Password@123):');
  console.log('  Admin:     admin@athenaeum.edu');
  console.log('  Librarian: librarian@athenaeum.edu');
  console.log('  Student:   aarav.sharma@athenaeum.edu');
};

if (require.main === module) {
  connectDB()
    .then(seedData)
    .then(() => mongoose.connection.close())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seeding error:', err);
      process.exit(1);
    });
}

module.exports = seedData;
