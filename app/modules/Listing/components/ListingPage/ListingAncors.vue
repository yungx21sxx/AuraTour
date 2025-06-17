<template>
<!--	<nav id="nav" class="relative z-10 w-full">-->
<!--		&lt;!&ndash; Обёртка для скролла на мобилках &ndash;&gt;-->
<!--		<div-->
<!--			class="w-full overflow-x-auto sm:overflow-visible px-2"-->
<!--		>-->
<!--			&lt;!&ndash; Контейнер для центрирования и подложки &ndash;&gt;-->
<!--			<div class="relative inline-flex sm:justify-center sm:w-auto min-w-max">-->
<!--				&lt;!&ndash; Подложка, теперь двигается вместе с контентом &ndash;&gt;-->
<!--				<div-->
<!--					class="absolute inset-0 bg-md3-surfaceContainerHighest/80 rounded-full backdrop-blur-md pointer-events-none"-->
<!--				></div>-->
<!--				-->
<!--				<ul-->
<!--					:class="{ mobile: isMobile }"-->
<!--					class="relative z-10 flex gap-1 px-2 py-2 rounded-full bg-md3-surface"-->
<!--				>-->
<!--					<li-->
<!--						v-for="(link, index) in computedLinks"-->
<!--						:key="index"-->
<!--						class="relative list-none shrink-0"-->
<!--					>-->
<!--						<button-->
<!--							@click.prevent="scrollToSection(link.id)"-->
<!--							class="relative px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-300 ease-out-->
<!--							md3-onSurfaceVariant hover:bg-md3-secondaryContainer/30"-->
<!--							:class="{-->
<!--							'bg-md3-secondaryContainer text-md3-onSecondaryContainer shadow-md scale-105':-->
<!--								activeSectionId === link.id-->
<!--						}"-->
<!--						>-->
<!--							<span class="relative z-10">{{ link.name }}</span>-->
<!--							-->
<!--							&lt;!&ndash; Анимация активного кружка &ndash;&gt;-->
<!--							<transition name="scale-fade">-->
<!--								<div-->
<!--									v-if="activeSectionId === link.id"-->
<!--									class="absolute inset-0 rounded-full bg-md3-secondary-container animate-ping z-0"-->
<!--								></div>-->
<!--							</transition>-->
<!--						</button>-->
<!--					</li>-->
<!--				</ul>-->
<!--			</div>-->
<!--		</div>-->
<!--	</nav>-->
	
	<nav id="nav" class="navigation">
		<ul :class="{ 'navigation-list': true, mobile: isMobile }">
			<li
				v-for="(link, index) in computedLinks"
				:key="index"
				:class="{ active: activeSectionId === link.id }"
				@click.prevent="scrollToSection(link.id)"
			>
				{{ link.name }}
			</li>
		</ul>
	</nav>


</template>

<script lang="ts" setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import useListing from "~/modules/Listing/composables/useListing";
import useFavorites from "~/components/pages/Favorites/useFavorites";


const {listing, listingSourceType, aleanListing} = useListing();



interface Link {
	name: string
	id: string
	enable: boolean,
}

const links: Link[] = [
	{
		name: 'Фото',
		id: 'gallery',
		enable: true,
	},
	{
		name: 'Номера',
		id: 'rooms',
		enable: listingSourceType.value === 'MANUAL' ? listing.value.isHotelType : true
	},
	{
		name: 'Описание',
		id: 'about',
		enable: true,
	},
	{
		name: 'Правила',
		id: 'rules',
		enable: true,
	},
	{
		name: 'На карте',
		id: 'map',
		enable: true,
	},
	{
		name: 'Отзывы',
		id: 'reviews',
		enable: true,
	},
]

const computedLinks = computed(() => links.filter(link => link.enable))

const activeSectionId = ref('gallery')
const isMobile = ref(false)

const checkIsMobile = () => {
	isMobile.value = window.innerWidth <= 768
}

const scrollToSection = (id: string) => {
	const element: HTMLElement | null = document.getElementById(id)
   const scrollContainer: HTMLElement | null = document.querySelector('.modal-content')
	if (element) {
		const elementPosition = element.getBoundingClientRect().top + window.pageYOffset;
      console.log(elementPosition)
      if (scrollContainer) {
         scrollContainer.scrollTo({
            top: elementPosition,
            behavior: 'smooth',
         })
      } else {
         window.scrollTo({
            top: elementPosition,
            behavior: 'smooth',
         })
      }

	}
}
const onScroll = () => {
	const scrollPosition = window.pageYOffset + window.innerHeight / 2
	
	for (const link of links) {
		const section = document.getElementById(link.id)
		if (section) {
			const sectionTop = section.offsetTop
			const sectionHeight = section.offsetHeight
			
			if (
				scrollPosition >= sectionTop &&
				scrollPosition < sectionTop + sectionHeight
			) {
				if (activeSectionId.value !== link.id) {
					activeSectionId.value = link.id
					scrollNavToActiveLink()
				}
				break
			}
		}
	}
}

const scrollNavToActiveLink = () => {
	const navRef = document.getElementById('nav')
	if (navRef) {
		const activeLink = navRef.querySelector('li.active') as HTMLElement
		if (activeLink) {
			const navRect = navRef.getBoundingClientRect()
			const linkRect = activeLink.getBoundingClientRect()
			
			const offset = linkRect.left - navRect.left
			const scrollPosition = navRef.scrollLeft + offset - navRect.width / 2 + linkRect.width / 2
			
			navRef.scrollTo({
				left: scrollPosition,
				behavior: 'smooth',
			})
		}
	}
}

onMounted(() => {
	checkIsMobile()
	window.addEventListener('resize', checkIsMobile)
	window.addEventListener('scroll', onScroll)
})

onBeforeUnmount(() => {
	window.removeEventListener('resize', checkIsMobile)
	window.removeEventListener('scroll', onScroll)
})
</script>

<style scoped>
.navigation {
	position: relative;
	width: 100%;
	overflow-x: auto;
	white-space: nowrap;
	-ms-overflow-style: none;
	scrollbar-width: none;
}

.navigation::-webkit-scrollbar {
	display: none;
}

.navigation-list {
	display: flex;
	list-style: none;
	padding: 0;
	margin: 0;
	-ms-overflow-style: none;
	scrollbar-width: none;
	flex-wrap: nowrap;
	overflow-x: auto;
}

.navigation-list::-webkit-scrollbar {
	display: none;
}

.navigation-list li {
	color: #6a6d81;
	cursor: pointer;
	display: inline-block;
	-webkit-flex-shrink: 0;
	-moz-flex-shrink: 0;
	flex-shrink: 0;
	font-size: 16px;
	height: 100%;
	line-height: 24px;
	padding: 16px 0;
	margin-right: 24px;
	position: relative;
	vertical-align: top;
	width: auto;
}


.navigation-list li.active:after {
	@apply bg-md3-primary;
	border-top-left-radius: 3px;
	border-top-right-radius: 3px;
	bottom: 0;
	content: "";
	display: block;
	height: 4px;
	position: absolute;
	width: calc(100% + 4px);
}

.navigation-list.mobile {
	flex-wrap: nowrap;
	overflow-x: auto;
}


@media (min-width: 769px) {
	.navigation-list {
		flex-wrap: wrap;
	}
}
</style>