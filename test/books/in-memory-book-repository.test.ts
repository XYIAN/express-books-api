import { InMemoryBookRepository } from '../../src/books/in-memory-book-repository.ts';
import { describeBookRepositoryContract } from './book-repository-contract.ts';

describeBookRepositoryContract('InMemoryBookRepository', () => new InMemoryBookRepository());
