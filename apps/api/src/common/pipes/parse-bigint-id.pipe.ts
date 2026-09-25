import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

const DECIMAL_ID = /^[1-9]\d*$/;
const POSTGRES_BIGINT_MAX = 9_223_372_036_854_775_807n;

@Injectable()
export class ParseBigIntIdPipe implements PipeTransform<string, bigint> {
  transform(value: string): bigint {
    if (!DECIMAL_ID.test(value)) {
      throw new BadRequestException('El identificador debe ser un entero decimal positivo');
    }

    const parsed = BigInt(value);
    if (parsed > POSTGRES_BIGINT_MAX) {
      throw new BadRequestException('El identificador excede el rango BIGINT permitido');
    }
    return parsed;
  }
}
