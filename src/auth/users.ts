import { User } from '../types';

// In-memory user store for JWT authentication
export const users: User[] = [
  {
    id: '1',
    username: 'admin',
    password: 'password123',
    role: 'admin',
  },
  {
    id: '2',
    username: 'user',
    password: 'user123',
    role: 'user',
  },
  {
    id: '3',
    username: 'demo',
    password: 'demo123',
    role: 'user',
  },
];

export function findUserByUsername(username: string): User | undefined {
  return users.find((u) => u.username === username);
}

export function findUserById(id: string): User | undefined {
  return users.find((u) => u.id === id);
}

export function validateUser(username: string, password: string): User | null {
  const user = findUserByUsername(username);
  if (user && user.password === password) {
    return user;
  }
  return null;
}

