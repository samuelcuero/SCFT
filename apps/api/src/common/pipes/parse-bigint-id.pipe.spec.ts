import { BadRequestException } from '@nestjs/common';
import { ParseBigIntIdPipe } from './parse-bigint-id.pipe';

describe('ParseBigIntIdPipe', () => {
  const pipe = new ParseBigIntIdPipe();
  it('preserves IDs beyond Number.MAX_SAFE_INTEGER', () => expect(pipe.transform('9007199254740993')).toBe(9007199254740993n));
  it.each(['0', '-1', '1.2', 'abc'])('rejects invalid ID %s', (value) => expect(() => pipe.transform(value)).toThrow(BadRequestException));
});
