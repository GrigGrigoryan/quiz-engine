import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../../common/enums/user-role.enum';

export async function createSuperAdmin(dataSource: DataSource): Promise<void> {
  const userRepository = dataSource.getRepository('User');

  // Check if super admin already exists
  const existingSuperAdmin = await userRepository.findOne({
    where: { role: UserRole.SUPER_ADMIN },
  });

  if (existingSuperAdmin) {
    console.log('👤 Super admin already exists, skipping...');
    return;
  }

  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log('👤 SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD not set, skipping super admin');
    return;
  }

  const superAdmin = userRepository.create({
    email,
    password: await bcrypt.hash(password, 10),
    role: UserRole.SUPER_ADMIN,
  });

  await userRepository.save(superAdmin);

  console.log(`👤 Super admin created: ${email}`);
}
