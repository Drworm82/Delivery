import { Injectable } from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service'

import { CreateProductDto } from './dto/create-product.dto'

import { UpdateProductDto } from './dto/update-product.dto'

@Injectable()
export class ProductsService {

  constructor(

    private prisma:
    PrismaService,
  ) {}

  /* #########################################################
     FIND ALL PRODUCTS
  ######################################################### */

  async findAll() {

    return this.prisma.product.findMany({

      orderBy: {

        createdAt:
          'desc',
      },
    })
  }

  /* #########################################################
     CREATE PRODUCT
  ######################################################### */

  async create(

    data: CreateProductDto,
  ) {

    return this.prisma.product.create({

      data: {

        /* ###################################################
           BASIC
        ################################################### */

        name:
          data.name,

        description:
          data.description,

        category:
          data.category,

        /* ###################################################
           PRICING
        ################################################### */

        price:
          Number(data.price),
	
        weightKg:
          Number(data.weightKg || 0),

        /* ###################################################
           INVENTORY
        ################################################### */

        stock:
          Number(data.stock),

        active:
          data.active ?? true,

        /* ###################################################
           MEDIA
        ################################################### */

        imageUrl:
          data.imageUrl,
      },
    })
  }

  /* #########################################################
     UPDATE PRODUCT
  ######################################################### */

  async update(

    id: string,

    data: UpdateProductDto,
  ) {

    return this.prisma.product.update({

      where: {
        id,
      },

      data: {

        /* ###################################################
           BASIC
        ################################################### */

        ...(data.name !== undefined && {

          name:
            data.name,
        }),

        ...(data.description !== undefined && {

          description:
            data.description,
        }),

        ...(data.category !== undefined && {

          category:
            data.category,
        }),

        /* ###################################################
           PRICING
        ################################################### */

        ...(data.price !== undefined && {

          price:
            Number(data.price),
        }),

        ...(data.weightKg !== undefined && {

          weightKg:
            Number(data.weightKg),
        }),

        /* ###################################################
           INVENTORY
        ################################################### */

        ...(data.stock !== undefined && {

          stock:
            Number(data.stock),
        }),

        ...(data.active !== undefined && {

          active:
            data.active,
        }),

        /* ###################################################
           MEDIA
        ################################################### */

        ...(data.imageUrl !== undefined && {

          imageUrl:
            data.imageUrl,
        }),
      },
    })
  }

  /* #########################################################
     DELETE PRODUCT
  ######################################################### */

  async delete(id: string) {

    return this.prisma.product.delete({

      where: {
        id,
      },
    })
  }
}
