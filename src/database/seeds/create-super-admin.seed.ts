import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { UserRole } from '../../common/enums/user-role.enum';
import { User } from '../../users/entities/user.entity';

export async function createSuperAdmin(dataSource: DataSource): Promise<void> {
  const users = dataSource.getRepository(User);
  if (await users.findOne({ where: { role: UserRole.SUPER_ADMIN } })) {
    return;
  }

  const { SUPER_ADMIN_EMAIL: email, SUPER_ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) {
    console.log('SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD not set, skipping super admin');
    return;
  }

  await users.save(
    users.create({ email, password: await bcrypt.hash(password, 10), role: UserRole.SUPER_ADMIN }),
  );
  console.log(`Super admin created: ${email}`);
}
