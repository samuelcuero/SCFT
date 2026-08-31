import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

const DECIMAL_ID = /^[1-9]\d*$/;

@Injectable()
export class ParseBigIntIdPipe implements PipeTransform<string, bigint> {
  transform(value: string): bigint {
    if (!DECIMAL_ID.test(value)) {
      throw new BadRequestException('El identificador debe ser un entero decimal positivo');
    }

    return BigInt(value);
  }
}
