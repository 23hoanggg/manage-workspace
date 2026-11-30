<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

## Description

Backend NestJS monorepo: `gateway`, `auth-service`, `image-service`, `pdf-service`.

## Project setup

```bash
$ pnpm install
$ docker compose up -d

$ pnpm db:migrate:auth
$ pnpm db:migrate:image
$ pnpm db:migrate:pdf
$ pnpm db:seed
```

## Compile and run the project

```bash
# all apps (watch mode)
$ pnpm dev

# one app
$ pnpm start:dev <app>

# production
$ pnpm build <app>
$ node dist/apps/<app>/main.js
```

## Database

```bash
$ pnpm db:generate
$ pnpm db:migrate:<auth|image|pdf>
$ pnpm db:studio:<auth|image|pdf>
```

## Other commands

```bash
$ pnpm proto:gen
$ pnpm lint
$ pnpm format
```

## Run tests

```bash
$ pnpm test
$ pnpm test:e2e
$ pnpm test:cov
```

## Resources

- [NestJS Documentation](https://docs.nestjs.com)
- [Prisma Documentation](https://www.prisma.io/docs)
- [better-auth Documentation](https://www.better-auth.com/docs)
