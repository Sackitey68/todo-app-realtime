require("dotenv").config();

const request = require("supertest");
const app = require("../app");
const User = require("../models/User");

// Mock the User model to prevent actual database calls
jest.mock("../models/User");

// Helper to create a chainable mock query
const createMockQuery = (resolvedValue) => {
  const query = {
    select: jest.fn().mockReturnThis(), 
  };
  // Make the query object "thenable" so `await query` resolves correctly
  query.then = function (onFulfilled, onRejected) {
    return Promise.resolve(resolvedValue).then(onFulfilled, onRejected);
  };
  return query;
};

describe("Auth API Endpoints", () => {
  beforeEach(() => {
    jest.clearAllMocks(); // Reset mocks before each test
  });

  const testUser = {
    username: "testuser",
    email: "testuser@example.com",
    password: "password123",
  };

  it("should register a new user", async () => {
    // Mock: User does not exist yet (findOne resolves to null)
    User.findOne.mockReturnValue(createMockQuery(null));

    // Mock: Successful user creation
    const mockNewUser = {
      _id: "mock-id-123",
      username: testUser.username,
      email: testUser.email,
      toJSON: () => ({
        _id: "mock-id-123",
        username: testUser.username,
        email: testUser.email,
      }),
    };
    User.create.mockResolvedValue(mockNewUser);

    const res = await request(app).post("/api/auth/signup").send(testUser);

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("token");
    expect(res.body.data.user.username).toBe(testUser.username);
  });

  it("should not register a user with existing email", async () => {
    // Mock: User already exists
    User.findOne.mockReturnValue(createMockQuery({ email: testUser.email }));

    const res = await request(app).post("/api/auth/signup").send(testUser);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("already exists");
  });

  it("should login an existing user", async () => {
    // Mock: User exists and password matches
    const mockUser = {
      _id: "mock-id-123",
      username: testUser.username,
      email: testUser.email,
      password: "hashed_password",
      matchPassword: jest.fn().mockResolvedValue(true),
      toJSON: () => ({
        _id: "mock-id-123",
        username: testUser.username,
        email: testUser.email,
      }),
    };
    // Mock findOne to return a chainable query that resolves to mockUser
    User.findOne.mockReturnValue(createMockQuery(mockUser));

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: testUser.email, password: testUser.password });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("token");
  });

  it("should not login with incorrect password", async () => {
    // Mock: User exists but password does NOT match
    const mockUser = {
      _id: "mock-id-123",
      username: testUser.username,
      email: testUser.email,
      password: "hashed_password",
      matchPassword: jest.fn().mockResolvedValue(false),
    };
    User.findOne.mockReturnValue(createMockQuery(mockUser));

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: testUser.email, password: "wrongpassword" });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Invalid email or password");
  });
});
